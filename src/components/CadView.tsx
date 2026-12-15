"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { padBox } from "@/lib/projection";
import { meters } from "@/lib/format";
import {
  closeCorners,
  doorClearance,
  fitDoorToWall,
  followHallEdges,
  hallWalls,
  snapToWalls,
  WALL_THICKNESS_MM,
} from "@/lib/walls";
import {
  commitDraft,
  doorWalls,
  draftPreview,
  DRAFT_SNAP_MM,
} from "@/lib/draft";
import { zoneDef } from "@/lib/zones";
import { objectOf } from "@/lib/objects";
import { drawnLook, drawnPath } from "@/lib/drawnStyle";
import { idsInBox, selectionBox } from "@/lib/selection";
import { snapMove, type SnapGuide } from "@/lib/machineSnap";
import { ObjectSymbol } from "./ObjectSymbol";
import { DIR_VEC, cutTriangle, transformDir } from "@/lib/geometry";
import { HALL_LIMITS } from "@/lib/limits";
import {
  dimensionLength,
  makeDimension,
  MAX_DIMENSIONS,
  MIN_DIMENSION_MM,
  angleDeg,
  cornerPoints,
  measureEnd,
  snapToPoint,
  type MeasureSnap,
} from "@/lib/dimensions";
import { ROTATE_ARC, ROTATE_TIP, TipCard, ViewBar } from "./ui";
import { toolHelp } from "./toolHelp";
import { TopViewImage } from "./TopViewImage";
import type {
  Box,
  Dimension,
  DrawnObject,
  DrawnKind,
  Machine,
  Placement,
  Vec2,
} from "@/lib/types";
import type { Tool, ViewMode } from "@/store/useConfigStore";
import { MACHINE_DRAG_TYPE } from "@/lib/dragTypes";
import { useT } from "@/lib/i18n";

/** Rutnätets delning i planvyn, mm. */
const GRID_MM = 1000;
/** Maskiner snappar till samma raster som det som ritas, mm. */
const SNAP_MM = DRAFT_SNAP_MM;
const PAD_MM = 4000;

type Draft = { kind: Exclude<Tool, "select" | "measure">; box: Box } | null;

/** Markeringsrutan medan den dras, i världskoordinater. */
type Marquee = { from: Vec2; to: Vec2 } | null;

/** Väggens och portens tjocklek, mm. */

/** Mätningen på ritningen. Klar när man släppt — då kan den sparas. */
type Measure = {
  from: Vec2;
  to: Vec2;
  done?: boolean;
  /** Vad ändarna fäste mot: ett hörn, en låst vinkel eller inget. */
  snapFrom?: MeasureSnap;
  snapTo?: MeasureSnap;
  /** Var notisen ska stå, i ritytans skärmkoordinater. Satt när mätningen är klar. */
  screen?: { x: number; y: number };
} | null;

const snap = (v: number) => Math.round(v / SNAP_MM) * SNAP_MM;
/** Hallens mått snappar grövre än maskinerna: halvmeter räcker för en lokal. */
const HALL_SNAP_MM = 500;

/** Förklaring som visas intill muspekaren när man håller den över något i ritningen. */
type Hover = { title: string; body?: string; x: number; y: number } | null;

/** Hallen medan man drar i dess kant. */
type HallDrag = { lengthMm: number; widthMm: number } | null;

type TipHandlers = (
  title: string,
  body?: string,
) => {
  onPointerEnter: (e: React.PointerEvent) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerLeave: () => void;
};

export function CadView() {
  const {
    config,
    layout,
    view,
    tool,
    selectedId,
    selectedIds,
    showZones,
    showFlow,
    select,
    selectMany,
    selectLine,
    beginGesture,
    endGesture,
    moveSelection,
    turnSelection,
    objectKind,
    underlay,
    moveMachine,
    turnMachine,
    addMachine,
    library,
    draggingMachineId,
    updateDrawn,
    turnDrawn,
    addDrawn,
    setTool,
    zoneKind,
    mirrorMachine,
    update,
    addDimension,
    updateDimension,
    setLength,
  } = useConfigStore();

  const svgRef = useRef<SVGSVGElement | null>(null);
  const t = useT();
  const [draft, setDraft] = useState<Draft>(null);
  const [measure, setMeasure] = useState<Measure>(null);
  const [marquee, setMarquee] = useState<Marquee>(null);
  const [guides, setGuides] = useState<SnapGuide[]>([]);
  /** Ett sparat mått vars ände dras, innan det sparas om. */
  const [editing, setEditing] = useState<Dimension | null>(null);

  /** Sparar mätningen som en måttlinje på ritningen, med kommentaren om det finns en. */
  const saveMeasure = useCallback(
    (note: string) => {
      if (!measure?.done) return;
      // Schemat tar högst MAX_DIMENSIONS; fler gjorde hela konfigurationen ogiltig.
      if ((config.dimensions?.length ?? 0) >= MAX_DIMENSIONS) return;
      const dimension = makeDimension(measure.from, measure.to);
      if (dimension)
        addDimension(
          note.trim() ? { ...dimension, note: note.trim() } : dimension,
        );
      setMeasure(null);
      setTool("select");
    },
    [measure, addDimension, setTool, config.dimensions],
  );

  // En mätning som inte sparats försvinner när man byter verktyg.
  useEffect(() => {
    if (tool !== "measure") setMeasure(null);
  }, [tool]);

  /*
   * Utsnittet som gällde när ett drag började.
   *
   * Vyn ramar in allt som finns i hallen, så den räknas om när en maskin
   * flyttas — och då glider ritningen under pekaren mitt i draget. Maskinen
   * drev i sidled fast man bara drog neråt. Under ett drag står utsnittet
   * still och släpps när man släpper.
   */
  const [frozen, setFrozen] = useState<Box | null>(null);
  /** Punkten en maskin ur katalogen skulle landa i, medan den dras. */
  const [dropAt, setDropAt] = useState<Vec2 | null>(null);
  const dragged = draggingMachineId
    ? (library.machines.find((m) => m.id === draggingMachineId) ?? null)
    : null;
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Vec2>({ x: 0, y: 0 });
  const [hover, setHover] = useState<Hover>(null);
  const [hallDrag, setHallDrag] = useState<HallDrag>(null);

  /** Hallen som den ser ut just nu — med kanten där musen är, medan man drar i den. */
  const hall = hallDrag ? { ...config.hall, ...hallDrag } : config.hall;
  const hallBox: Box = { x: 0, y: 0, l: hall.lengthMm, w: hall.widthMm };
  /** Det ritade, med portarna i hallens kant följande kanten medan den dras. */
  const drawn = followHallEdges(config.drawn, config.hall, hall);
  const contentBox: Box = useMemo(() => {
    const boxes = [
      { x: 0, y: 0, l: config.hall.lengthMm, w: config.hall.widthMm },
      layout.bounds,
    ];
    for (const d of config.drawn)
      boxes.push({ x: d.x, y: d.y, l: d.l, w: d.w });
    if (underlay)
      boxes.push({
        x: underlay.x,
        y: underlay.y,
        l: underlay.widthMm,
        w: underlay.widthMm * underlay.aspect,
      });
    const minX = Math.min(...boxes.map((b) => b.x));
    const minY = Math.min(...boxes.map((b) => b.y));
    const maxX = Math.max(...boxes.map((b) => b.x + b.l));
    const maxY = Math.max(...boxes.map((b) => b.y + b.w));
    return { x: minX, y: minY, l: maxX - minX, w: maxY - minY };
  }, [
    config.hall.lengthMm,
    config.hall.widthMm,
    layout.bounds,
    config.drawn,
    underlay,
  ]);

  const viewBox = useMemo(() => {
    const framed = frozen ?? contentBox;
    const base = padBox(framed, PAD_MM);
    const cx = base.x + base.l / 2 + pan.x;
    const cy = base.y + base.w / 2 + pan.y;
    const l = base.l / zoom;
    const w = base.w / zoom;
    return { x: cx - l / 2, y: cy - w / 2, l, w };
  }, [contentBox, frozen, zoom, pan]);

  /** Skärmkoordinat → världskoordinat (mm), via SVG:ns egen transform. */
  const toWorld = useCallback(
    (event: { clientX: number; clientY: number }): Vec2 | null => {
      const svg = svgRef.current;
      if (!svg) return null;
      const ctm = svg.getScreenCTM();
      if (!ctm) return null;
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
        ctm.inverse(),
      );
      return { x: point.x, y: point.y };
    },
    [],
  );

  const strokeUnit = viewBox.l / 900;
  /**
   * Hörn som mätningen fäster mot: hallens, väggarnas, portarnas, zonernas
   * och maskinernas, och ändarna på mått som redan står på ritningen.
   */
  const measurePoints = useMemo(
    () => [
      ...cornerPoints([
        { x: 0, y: 0, l: config.hall.lengthMm, w: config.hall.widthMm },
        ...config.drawn,
        ...layout.placements.map((p) => p.bbox),
      ]),
      ...(config.dimensions ?? []).flatMap((d) => [d.from, d.to]),
    ],
    [config.hall.lengthMm, config.hall.widthMm, config.drawn, layout.placements, config.dimensions],
  );
  /** Räckvidden för att fästa, 14 skärmpunkter omräknat till mm. */
  const snapReachMm = () => {
    const scale = svgRef.current?.getScreenCTM()?.a;
    return scale ? 14 / scale : strokeUnit * 14;
  };
  /** Befintliga väggar, som nya väggar och portar fäster mot. */
  const walls = config.drawn.filter((d) => d.kind === "wall");

  /** Visar en förklaring vid muspekaren. Används av allt i ritningen som har något att säga. */
  const tip: TipHandlers = (title, body) => ({
    onPointerEnter: (e) =>
      setHover({ title, body, x: e.clientX, y: e.clientY }),
    onPointerMove: (e) => setHover({ title, body, x: e.clientX, y: e.clientY }),
    onPointerLeave: () => setHover(null),
  });

  /* ── Drag av maskin ──────────────────────────────────────────────────── */
  const startDrag = (placement: Placement, event: React.PointerEvent) => {
    event.stopPropagation();
    // Med ett ritverktyg i handen ritar man, också ovanpå en maskin. Förut
    // svalde maskinen trycket och ingenting hände: en truckgata som skulle
    // dras tvärs över linjen gick inte att börja där den skulle börja.
    if (tool !== "select") {
      startGround(event);
      return;
    }
    // Skift eller Ctrl lägger till och tar bort ur markeringen, utan drag.
    if (event.shiftKey || event.ctrlKey || event.metaKey) {
      select(placement.instanceId, { toggle: true });
      return;
    }
    /*
     * Står maskinen i en markering av flera följer hela markeringen med —
     * så flyttas en linje i ett moment. Annars markeras maskinen ensam.
     */
    const group =
      selectedIds.length > 1 && selectedIds.includes(placement.instanceId);
    if (!group) select(placement.instanceId);

    /*
     * Koordinatsystemet låses vid draget.
     *
     * toWorld frågar SVG:n om dess transform varje gång. Den ändras mitt i
     * draget — vyn ramar om sig, panelen öppnas — och då betyder samma punkt
     * på skärmen olika punkter i hallen från ett ögonblick till nästa.
     * Maskinen drev i sidled fast man bara drog neråt. Med matrisen från
     * nedtryckningen följer maskinen pekaren.
     */
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!ctm) return;
    const frozenInverse = ctm.inverse();
    const at = (e: { clientX: number; clientY: number }): Vec2 => {
      const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
        frozenInverse,
      );
      return { x: point.x, y: point.y };
    };

    const start = at(event);
    /*
     * Positionen sätts absolut, inte som en förskjutning. Maskinen står där
     * den står — den räknas inte fram ur något annat — så draget behöver
     * inte veta vad den hade för utgångsläge, bara var den hamnar.
     */
    const origin = { ...placement.origin };
    setFrozen(contentBox);
    // Hela draget är ett steg att ångra, hur många rörelser det än blir.
    beginGesture();

    /*
     * Det som dras och det det kan snäppa mot, i lägena när draget började.
     * Se lib/machineSnap: port mot port, sedan kanter och mittlinjer, annars
     * rastret. Alt släpper snäppningen och ger bara rastret.
     */
    const movingIds = new Set(group ? selectedIds : [placement.instanceId]);
    const moving = layout.placements.filter((p) => movingIds.has(p.instanceId));
    const others = layout.placements.filter((p) => !movingIds.has(p.instanceId));
    const threshold = strokeUnit * 10;

    const move = (e: PointerEvent) => {
      const now = at(e);
      const raw = { x: now.x - start.x, y: now.y - start.y };
      const { delta, guides } = e.altKey
        ? snapMove([], [], raw, 0, snap, origin)
        : snapMove(moving, others, raw, threshold, snap, origin);
      setGuides(guides);
      if (group) {
        moveSelection(delta);
        return;
      }
      moveMachine(placement.instanceId, {
        x: origin.x + delta.x,
        y: origin.y + delta.y,
      });
    };
    const up = () => {
      setFrozen(null);
      setGuides([]);
      endGesture();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  /* ── Längdhandtag ─────────────────────────────────────────────────────── */
  /*
   * En maskin med steglös längd, som rullbanan, dras ut eller in i änden.
   * Den andra änden står kvar. Längden följer maskinens egen längdriktning,
   * hur den än är vriden, och snäpps till en decimeter.
   */
  const startLength = (placement: Placement, event: React.PointerEvent) => {
    event.stopPropagation();
    const range = placement.machine.parametricLength;
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!range || !ctm) return;
    const inverse = ctm.inverse();
    const at = (e: { clientX: number; clientY: number }): Vec2 => {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
      return { x: p.x, y: p.y };
    };
    const dir = lengthDir(placement.rotation);
    const b = placement.bbox;
    // Den fasta änden: sidan mot längdriktningen.
    const fixed =
      dir.x > 0 ? b.x : dir.x < 0 ? b.x + b.l : dir.y > 0 ? b.y : b.y + b.w;
    const id = placement.instanceId;
    setFrozen(contentBox);
    beginGesture();
    const move = (e: PointerEvent) => {
      const p = at(e);
      const reach = dir.x !== 0 ? (p.x - fixed) * dir.x : (p.y - fixed) * dir.y;
      const mm = Math.min(
        range.maxMm,
        Math.max(range.minMm, Math.round(reach / 100) * 100),
      );
      setLength(id, mm);
      // Håll den fasta änden kvar där den stod.
      const now = useConfigStore
        .getState()
        .layout.placements.find((q) => q.instanceId === id);
      const item = useConfigStore
        .getState()
        .config.line.find((i) => i.instanceId === id);
      if (!now || !item) return;
      const nb = now.bbox;
      const nowFixed =
        dir.x > 0 ? nb.x : dir.x < 0 ? nb.x + nb.l : dir.y > 0 ? nb.y : nb.y + nb.w;
      const shift = fixed - nowFixed;
      if (Math.abs(shift) < 1) return;
      const base = item.pos ?? { x: nb.x, y: nb.y };
      moveMachine(
        id,
        dir.x !== 0
          ? { x: base.x + shift, y: base.y }
          : { x: base.x, y: base.y + shift },
      );
    };
    const up = () => {
      setFrozen(null);
      endGesture();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  /* ── Hörnhandtag på ritade objekt ────────────────────────────────────── */
  /*
   * En zon, vägg eller ett objekt ändras i efterhand genom att dra i ett
   * hörn. Det motsatta hörnet står kvar. Förut gick storleken bara att
   * skriva in i inspektorn, eller så fick man rita om ytan.
   */
  const startResize = (
    object: DrawnObject,
    corner: "nw" | "ne" | "se" | "sw",
    event: React.PointerEvent,
  ) => {
    event.stopPropagation();
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!ctm) return;
    const inverse = ctm.inverse();
    const at = (e: { clientX: number; clientY: number }): Vec2 => {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
      return { x: p.x, y: p.y };
    };
    const fixed = {
      x: corner === "nw" || corner === "sw" ? object.x + object.l : object.x,
      y: corner === "nw" || corner === "ne" ? object.y + object.w : object.y,
    };
    const MIN = 200;
    setFrozen(contentBox);
    setHover(null);
    beginGesture();
    const move = (e: PointerEvent) => {
      const p = at(e);
      const x = snap(p.x);
      const y = snap(p.y);
      const x0 = Math.min(x, fixed.x);
      const x1 = Math.max(x, fixed.x);
      const y0 = Math.min(y, fixed.y);
      const y1 = Math.max(y, fixed.y);
      updateDrawn(object.id, {
        x: x1 - x0 < MIN ? (x < fixed.x ? fixed.x - MIN : fixed.x) : x0,
        y: y1 - y0 < MIN ? (y < fixed.y ? fixed.y - MIN : fixed.y) : y0,
        l: Math.max(MIN, x1 - x0),
        w: Math.max(MIN, y1 - y0),
      });
    };
    const up = () => {
      setFrozen(null);
      endGesture();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  /* ── Drag av ritat objekt ────────────────────────────────────────────── */
  const startDragDrawn = (object: DrawnObject, event: React.PointerEvent) => {
    event.stopPropagation();
    // Samma sak som för maskinerna: ritverktyget går före. En zon ritas lika
    // gärna ovanpå en annan.
    if (tool !== "select") {
      startGround(event);
      return;
    }
    if (event.shiftKey || event.ctrlKey || event.metaKey) {
      select(object.id, { toggle: true });
      return;
    }
    const group = selectedIds.length > 1 && selectedIds.includes(object.id);
    if (!group) select(object.id);

    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!ctm) return;
    const frozenInverse = ctm.inverse();
    const at = (e: { clientX: number; clientY: number }): Vec2 => {
      const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
        frozenInverse,
      );
      return { x: point.x, y: point.y };
    };

    const start = at(event);
    const from = { x: object.x, y: object.y };
    setFrozen(contentBox);
    setHover(null);
    beginGesture();
    const hostWalls = doorWalls(
      walls.filter((w) => w.id !== object.id),
      config.hall,
    );

    const move = (e: PointerEvent) => {
      const now = at(e);
      const moved = {
        x: snap(from.x + (now.x - start.x)),
        y: snap(from.y + (now.y - start.y)),
      };
      if (group) {
        moveSelection({ x: moved.x - from.x, y: moved.y - from.y });
        return;
      }
      /*
       * En port hör till en vägg. Den glider längs väggen den sitter i och
       * kan hoppa över till en annan vägg eller hallens kant — redan medan
       * man drar, så att avstånden till väggarna som visas stämmer med var
       * den hamnar. Långt från alla väggar blir den en lös ruta som förut.
       */
      if (object.kind === "door") {
        const alongX = object.l >= object.w;
        const centre = {
          x: object.x + object.l / 2 + (now.x - start.x),
          y: object.y + object.w / 2 + (now.y - start.y),
        };
        const width = alongX ? object.l : object.w;
        const guess: Box = alongX
          ? {
              x: snap(centre.x - width / 2),
              y: centre.y - 250,
              l: width,
              w: 500,
            }
          : {
              x: centre.x - 250,
              y: snap(centre.y - width / 2),
              l: 500,
              w: width,
            };
        const fitted = fitDoorToWall(guess, hostWalls, 1500);
        updateDrawn(
          object.id,
          fitted ?? { ...moved, l: object.l, w: object.w },
        );
        return;
      }
      updateDrawn(object.id, moved);
    };
    const up = () => {
      setFrozen(null);
      endGesture();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  /* ── Sparade mått ────────────────────────────────────────────────────── */
  /*
   * Ett sparat mått markeras med ett klick. Den markerade måttlinjens ändar
   * går att dra; måttet sparas om när man släpper, så att ett drag blir ett
   * steg att ångra. Skift låser till vågrätt eller lodrätt.
   */
  const startDimension = (
    dimension: Dimension,
    end: "from" | "to" | null,
    event: React.PointerEvent,
  ) => {
    event.stopPropagation();
    select(dimension.id);
    if (tool !== "select" || !end) return;
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!ctm) return;
    const inverse = ctm.inverse();
    setFrozen(contentBox);
    setHover(null);
    let latest = dimension;
    const move = (e: PointerEvent) => {
      const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
      const other = end === "from" ? dimension.to : dimension.from;
      const raw = {
        x: Math.round(pt.x / 10) * 10,
        y: Math.round(pt.y / 10) * 10,
      };
      const point = measureEnd(other, raw, measurePoints, snapReachMm(), e.shiftKey).point;
      latest = { ...dimension, [end]: point };
      setEditing(latest);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setFrozen(null);
      setEditing(null);
      if (latest !== dimension && dimensionLength(latest) >= MIN_DIMENSION_MM) {
        updateDimension(dimension.id, { from: latest.from, to: latest.to });
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  /* ── Ändra hallens yta ───────────────────────────────────────────────── */
  /*
   * Hallen visas med sin nya kant medan man drar men sparas först när man
   * släpper, så att ett drag blir ett steg att ångra. Utsnittet står still
   * under draget — annars växer ritningen under pekaren och kanten springer
   * ifrån den.
   */
  const startHallResize = (
    edge: "x" | "y" | "xy",
    event: React.PointerEvent,
  ) => {
    event.stopPropagation();
    if (tool !== "select") return;
    setHover(null);
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!ctm) return;
    const frozenInverse = ctm.inverse();
    setFrozen(contentBox);
    const clamp = (v: number, [lo, hi]: readonly [number, number]) =>
      Math.min(hi, Math.max(lo, Math.round(v / HALL_SNAP_MM) * HALL_SNAP_MM));
    let latest = {
      lengthMm: config.hall.lengthMm,
      widthMm: config.hall.widthMm,
    };

    const move = (e: PointerEvent) => {
      const now = new DOMPoint(e.clientX, e.clientY).matrixTransform(
        frozenInverse,
      );
      latest = {
        lengthMm:
          edge === "y"
            ? config.hall.lengthMm
            : clamp(now.x, HALL_LIMITS.lengthMm),
        widthMm:
          edge === "x"
            ? config.hall.widthMm
            : clamp(now.y, HALL_LIMITS.widthMm),
      };
      setHallDrag(latest);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setFrozen(null);
      setHallDrag(null);
      if (
        latest.lengthMm !== config.hall.lengthMm ||
        latest.widthMm !== config.hall.widthMm
      ) {
        update((d) => {
          d.drawn = followHallEdges(d.drawn, d.hall, latest);
          d.hall.lengthMm = latest.lengthMm;
          d.hall.widthMm = latest.widthMm;
        });
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  /* ── Rita vägg / no-go / mät ─────────────────────────────────────────── */
  const startGround = (event: React.PointerEvent) => {
    const start = toWorld(event);
    if (!start) return;

    if (tool === "select") {
      /*
       * Markeringsruta. Ett klick på golvet släpper markeringen som förut;
       * ett drag ritar en ruta och markerar det den fångar. Dragen åt höger
       * tar det som ligger helt inuti, åt vänster allt rutan nuddar. Med
       * skift läggs det till det som redan är markerat.
       */
      const additive = event.shiftKey || event.ctrlKey || event.metaKey;
      const screen = { x: event.clientX, y: event.clientY };
      let latest: Marquee = null;
      const move = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - screen.x, e.clientY - screen.y) < 4) return;
        const now = toWorld(e);
        if (!now) return;
        latest = { from: start, to: now };
        setMarquee(latest);
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        setMarquee(null);
        const m = latest as Marquee;
        if (!m) {
          if (!additive) select(null);
          return;
        }
        const box: Box = {
          x: Math.min(m.from.x, m.to.x),
          y: Math.min(m.from.y, m.to.y),
          l: Math.abs(m.to.x - m.from.x),
          w: Math.abs(m.to.y - m.from.y),
        };
        const { config: c, layout: l } = useConfigStore.getState();
        selectMany(idsInBox(c, l, box, m.to.x < m.from.x), { add: additive });
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      return;
    }

    if (tool === "measure") {
      /*
       * Skift låser måttet till vågrätt eller lodrätt. Släpper man ligger
       * mätningen kvar med en knapp för att spara den på ritningen.
       */
      const reach = snapReachMm();
      const corner = snapToPoint(start, measurePoints, reach);
      const from = corner ?? start;
      const snapFrom: MeasureSnap = corner ? "corner" : null;
      let latest: NonNullable<Measure> = { from, to: from, snapFrom };
      setMeasure(latest);
      const move = (e: PointerEvent) => {
        const now = toWorld(e);
        if (!now) return;
        const end = measureEnd(from, now, measurePoints, reach, e.shiftKey);
        latest = { from, to: end.point, snapFrom, snapTo: end.snap };
        setMeasure(latest);
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        // Samma prövning som när måttet sparas — annars kunde notisen erbjuda
        // att spara ett mått som avrundningen sedan gjorde för kort.
        if (!makeDimension(latest.from, latest.to)) {
          setMeasure(null);
          return;
        }
        // Notisen ställs vid måttets mitt, räknat om till ritytans pixlar.
        const svg = svgRef.current;
        const ctm = svg?.getScreenCTM();
        const frame = svg?.parentElement?.getBoundingClientRect();
        const mid = new DOMPoint(
          (latest.from.x + latest.to.x) / 2,
          (latest.from.y + latest.to.y) / 2,
        );
        const at = ctm && frame ? mid.matrixTransform(ctm) : null;
        setMeasure({
          ...latest,
          done: true,
          screen:
            at && frame
              ? { x: at.x - frame.left, y: at.y - frame.top }
              : undefined,
        });
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      return;
    }

    const kind = tool;
    let latest: NonNullable<Draft> | null = null;
    const move = (e: PointerEvent) => {
      const now = toWorld(e);
      if (!now) return;
      latest = {
        kind,
        box: draftPreview(kind, start, now, walls, config.hall),
      };
      setDraft(latest);
    };

    // Lagret ändras här och inte inuti setDraft: en uppdatering av lagret
    // mitt i en annan komponents rendering är något React varnar för.
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDraft(null);
      const current = latest as NonNullable<Draft> | null;
      if (!current) return;
      // Samma funktion som modellvyn anropar: ett objekt ritat i 3D blir
      // exakt samma låda med exakt samma namn som ett ritat i planen.
      const object = commitDraft(current.kind, current.box, {
        drawn: config.drawn,
        walls,
        hall: config.hall,
        zone: zoneKind,
        object: objectKind,
        t,
      });
      if (!object) return;
      addDrawn(object);
      /*
       * Objekt och zoner ställs ofta ut i rader — en pelare i varje
       * stomlinje, en truckgata runt varje linje. Verktyget står kvar så
       * att nästa går att lägga direkt; Esc eller V går tillbaka.
       */
      if (current.kind !== "object" && current.kind !== "zone")
        setTool("select");
    };

    /*
     * Ett klick med objektverktyget ställer ut objektet i sin egen storlek.
     * Utan rörelse finns inget utkast, så klicket hanteras för sig.
     */
    if (kind === "object") {
      latest = { kind, box: { x: start.x, y: start.y, l: 0, w: 0 } };
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const onWheel = (event: React.WheelEvent) => {
    event.preventDefault();
    setZoom((z) =>
      Math.min(6, Math.max(0.4, z * (event.deltaY < 0 ? 1.12 : 0.89))),
    );
  };

  const fit = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const errorIds = new Set(
    layout.diagnostics
      .filter((d) => d.severity === "error")
      .flatMap((d) => d.instanceIds),
  );
  const warnIds = new Set(
    layout.diagnostics
      .filter((d) => d.severity === "warning")
      .flatMap((d) => d.instanceIds),
  );

  const fillFor = (p: Placement) => (p.aux ? "#ffffff" : "#f7f7f8");
  const selectedSet = new Set(selectedIds);
  const strokeFor = (p: Placement) => {
    if (selectedSet.has(p.instanceId)) return "#2f5f8a";
    if (errorIds.has(p.instanceId)) return "#c8102e";
    if (warnIds.has(p.instanceId)) return "#d18b00";
    return "#17202a";
  };
  const labelFor = (p: Placement) =>
    p.aux ? p.machine.sku.split("-")[0] : String(p.pos);

  const cursor = tool === "select" ? "default" : "crosshair";

  /*
   * Portavstånd: för porten som ritas, dras eller är markerad. Mätt till
   * närmaste vägg på vardera sidan längs väggen den sitter i.
   */
  const doors = drawn.filter((d) => d.kind === "door");
  const measuredId = draft?.kind === "door" ? null : selectedId;
  const measuredDoor: Box | null =
    draft?.kind === "door"
      ? draft.box
      : (() => {
          const door = doors.find((d) => d.id === measuredId);
          return door ? { x: door.x, y: door.y, l: door.l, w: door.w } : null;
        })();
  const clearance = measuredDoor
    ? doorClearance(
        measuredDoor,
        doorWalls(
          drawn.filter((d) => d.kind === "wall"),
          hall,
        ),
        doors
          .filter((d) => d.id !== measuredId)
          .map((d) => ({ x: d.x, y: d.y, l: d.l, w: d.w })),
      )
    : null;

  /* ── Släpp en maskin ur katalogen ────────────────────────────────────── */
  /*
   * Maskinen läggs där den släpps. Att först klicka fram den på ledig yta
   * och sedan dra den dit den ska är två moment för en sak. Rutan som ritas
   * under pekaren är maskinens verkliga fotavtryck — man ser vad man får
   * innan man släpper.
   */
  const dropMachine = (event: React.DragEvent): Machine | null => {
    const id = event.dataTransfer.getData(MACHINE_DRAG_TYPE);
    return id ? (library.machines.find((m) => m.id === id) ?? null) : null;
  };

  const onDragOver = (event: React.DragEvent) => {
    if (!event.dataTransfer.types.includes(MACHINE_DRAG_TYPE)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    const at = toWorld(event.nativeEvent);
    setDropAt(at ? { x: snap(at.x), y: snap(at.y) } : null);
  };

  const onDrop = (event: React.DragEvent) => {
    const machine = dropMachine(event);
    setDropAt(null);
    if (!machine) return;
    event.preventDefault();
    const at = toWorld(event.nativeEvent);
    if (at) addMachine(machine.id, { pos: { x: snap(at.x), y: snap(at.y) } });
  };

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-paper"
      onDragOver={onDragOver}
      onDragLeave={() => setDropAt(null)}
      onDrop={onDrop}
    >
      <svg
        ref={svgRef}
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.l} ${viewBox.w}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full touch-none select-none"
        /*
         * Tonen utanför hallen sitter på svg-elementet och inte bara på
         * bakgrundsrutan. Utsnittet är centrerat med "meet", så när vyns
         * proportioner inte matchar blir det en remsa ovanför och under —
         * och med färgen bara på rutan fick man två olika "utanför".
         */
        style={{ cursor, background: CANVAS_BG }}
        onWheel={onWheel}
      >
        <defs>
          <pattern
            id="grid"
            width={GRID_MM}
            height={GRID_MM}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M${GRID_MM} 0H0V${GRID_MM}`}
              fill="none"
              stroke="#17202a"
              strokeOpacity="0.07"
              strokeWidth={strokeUnit * 0.7}
            />
          </pattern>
          <pattern
            id="aisleHatch"
            width="900"
            height="900"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <path
              d="M0 0v900"
              stroke="#17202a"
              strokeOpacity="0.14"
              strokeWidth={strokeUnit * 1.2}
            />
          </pattern>
          <pattern
            id="nogoHatch"
            width="900"
            height="900"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-45)"
          >
            <path
              d="M0 0v900"
              stroke="#9f1239"
              strokeOpacity="0.4"
              strokeWidth={strokeUnit * 1.6}
            />
          </pattern>
          <pattern
            id="serviceHatch"
            width="700"
            height="700"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <path
              d="M0 0v700"
              stroke="#2f5f8a"
              strokeOpacity="0.3"
              strokeWidth={strokeUnit}
            />
          </pattern>
        </defs>

        {/*
         * Utanför hallen är det inget golv.
         *
         * Rutnätet låg förut över hela utsnittet och hallen var en tunn
         * streckad linje i det — man såg inte var lokalen tog slut förrän
         * regelverket sa ifrån. Nu bär hallen rastret och ytan utanför en
         * flat ton: det ljusa fältet är det man bygger på.
         *
         * Rutan fångar fortfarande klick för att avmarkera och för
         * ritverktygen, som får användas utanför hallen precis som förut.
         */}
        <rect
          x={viewBox.x}
          y={viewBox.y}
          width={viewBox.l}
          height={viewBox.w}
          fill="#e9eaec"
          onPointerDown={startGround}
        />

        <Plan2D
          hallBox={hallBox}
          config={config}
          drawn={drawn}
          hall={hall}
          onHallResize={startHallResize}
          tip={tip}
          tool={tool}
          layout={layout}
          onDrawnDown={startDragDrawn}
          onTurnDrawn={turnDrawn}
          turnTitle={t("cad.turn")}
          onMirror={mirrorMachine}
          mirrorTitle={t("cad.mirror")}
          showZones={showZones}
          strokeUnit={strokeUnit}
          fillFor={fillFor}
          strokeFor={strokeFor}
          dragging={draggingMachineId !== null}
          labelFor={labelFor}
          onMachineDown={startDrag}
          onMachineDouble={(p) => selectLine(p.instanceId)}
          onTurn={turnMachine}
          onTurnSelection={turnSelection}
          selectedId={selectedId}
          selectedIds={selectedIds}
          showFlow={showFlow}
          hideHallTitle={clearance !== null}
        />

        {marquee ? (
          <MarqueeBox marquee={marquee} strokeUnit={strokeUnit} />
        ) : null}

        {guides.length > 0 ? (
          <SnapGuides guides={guides} strokeUnit={strokeUnit} />
        ) : null}

        {tool === "select" && selectedIds.length <= 1
          ? drawn
              .filter((d) => d.id === selectedId && d.kind !== "door")
              .map((d) => (
                <ResizeHandles
                  key={d.id}
                  object={d}
                  strokeUnit={strokeUnit}
                  title={t("cad.resizeHandle")}
                  onDown={(corner, e) => startResize(d, corner, e)}
                />
              ))
          : null}

        {tool === "select" && selectedIds.length <= 1
          ? layout.placements
              .filter(
                (p) =>
                  p.instanceId === selectedId && p.machine.parametricLength,
              )
              .map((p) => (
                <LengthHandle
                  key={p.instanceId}
                  placement={p}
                  strokeUnit={strokeUnit}
                  title={t("cad.lengthHandle")}
                  onDown={(e) => startLength(p, e)}
                />
              ))
          : null}

        {draft ? <DraftShape draft={draft} strokeUnit={strokeUnit} /> : null}

        {clearance ? (
          <DoorDimensions clearance={clearance} strokeUnit={strokeUnit} />
        ) : null}

        {dropAt && dragged ? (
          <g pointerEvents="none">
            <rect
              x={dropAt.x - dragged.footprint.lengthMm / 2}
              y={dropAt.y - dragged.footprint.widthMm / 2}
              width={dragged.footprint.lengthMm}
              height={dragged.footprint.widthMm}
              fill="#2f5f8a"
              fillOpacity="0.12"
              stroke="#2f5f8a"
              strokeWidth={strokeUnit * 2}
              strokeDasharray={`${strokeUnit * 6} ${strokeUnit * 4}`}
            />
            <text
              x={dropAt.x}
              y={dropAt.y - dragged.footprint.widthMm / 2 - strokeUnit * 8}
              textAnchor="middle"
              fontSize={strokeUnit * 13}
              fill="#2f5f8a"
              className="num"
            >
              {dragged.name}
            </text>
          </g>
        ) : null}

        {(config.dimensions ?? []).map((d) => {
          const shown = editing?.id === d.id ? editing : d;
          return (
            <DimensionLine
              key={d.id}
              dimension={shown}
              selected={selectedId === d.id}
              strokeUnit={strokeUnit}
              interactive={tool === "select"}
              onDown={(end, e) => startDimension(d, end, e)}
              tip={tip(t("dim.saved"), t("dim.savedTip"))}
            />
          );
        })}

        {measure ? (
          <MeasureLine measure={measure} strokeUnit={strokeUnit} />
        ) : null}
      </svg>

      {measure?.done ? (
        <MeasureNotice
          key={`${measure.from.x}:${measure.from.y}:${measure.to.x}:${measure.to.y}`}
          lengthMm={dimensionLength(measure)}
          at={measure.screen}
          full={(config.dimensions?.length ?? 0) >= MAX_DIMENSIONS}
          onSave={saveMeasure}
          onDiscard={() => setMeasure(null)}
        />
      ) : null}

      {hover ? (
        <TipCard
          rect={{
            left: hover.x,
            right: hover.x,
            top: hover.y,
            bottom: hover.y + 12,
            width: 0,
            height: 12,
          }}
          side="bottom"
          title={hover.title}
          body={hover.body}
        />
      ) : null}

      {guides.length > 0 ? (
        <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 border border-[#d0247a] bg-white px-3 py-1.5 text-xs shadow-sm">
          {t("cad.snapHint")}
        </div>
      ) : null}

      {tool !== "select" ? (
        <div className="pointer-events-none absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 border border-accent bg-white px-3 py-1.5 text-xs shadow-sm">
          <span className="kicker text-accent">{toolHelp(t, tool).title}</span>
          <span>{toolHelp(t, tool).hint}</span>
          <kbd className="num border border-divider px-1 text-[10px] text-muted">
            Esc
          </kbd>
        </div>
      ) : null}

      {showZones && layout.placements.length > 0 ? (
        <ZoneLegend
          types={[...new Set(layout.placements.flatMap((p) => p.zones.map((z) => z.type)))]}
        />
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-between p-2">
        <ViewBar
          note={`${t("cad.plan")}, ${t("cad.snap", { mm: SNAP_MM })}`}
        />
        <button
          onClick={fit}
          className="pointer-events-auto h-8 rounded border border-divider bg-white px-3 text-[13px] text-subtle shadow-[0_1px_2px_rgba(23,32,42,0.06)] hover:bg-paper hover:text-ink"
        >
          {t("cad.fit")}
        </button>
      </div>
    </div>
  );
}

/* ── Planvy ───────────────────────────────────────────────────────────── */

function Plan2D({
  hallBox,
  config,
  layout,
  showZones,
  strokeUnit,
  fillFor,
  strokeFor,
  dragging,
  labelFor,
  onMachineDown,
  onMachineDouble,
  onTurn,
  onTurnSelection,
  onDrawnDown,
  onTurnDrawn,
  turnTitle,
  onMirror,
  mirrorTitle,
  selectedId,
  selectedIds,
  showFlow,
  hideHallTitle,
  drawn,
  hall,
  onHallResize,
  tip,
  tool,
}: {
  hallBox: Box;
  config: ReturnType<typeof useConfigStore.getState>["config"];
  drawn: DrawnObject[];
  hall: { lengthMm: number; widthMm: number; clearHeightMm: number };
  onHallResize: (edge: "x" | "y" | "xy", e: React.PointerEvent) => void;
  tip: TipHandlers;
  tool: Tool;
  layout: ReturnType<typeof useConfigStore.getState>["layout"];
  showZones: boolean;
  strokeUnit: number;
  fillFor: (p: Placement) => string;
  strokeFor: (p: Placement) => string;
  /** En maskin dras just nu ur katalogen; gränsen lyser upp. */
  dragging: boolean;
  labelFor: (p: Placement) => string;
  onMachineDown: (p: Placement, e: React.PointerEvent) => void;
  /** Dubbelklick markerar hela linjen maskinen står i. */
  onMachineDouble: (p: Placement) => void;
  onTurn: (instanceId: string, steps: number) => void;
  onTurnSelection: (steps: number) => void;
  onDrawnDown: (o: DrawnObject, e: React.PointerEvent) => void;
  onTurnDrawn: (id: string) => void;
  turnTitle: string;
  onMirror: (instanceId: string) => void;
  mirrorTitle: string;
  selectedId: string | null;
  selectedIds: string[];
  showFlow: boolean;
  /** Portens måttlinjer ligger där rubriken står; då får måtten platsen. */
  hideHallTitle: boolean;
}) {
  const bounds = layout.bounds;
  const underlay = useConfigStore((st) => st.underlay);
  const selected = new Set(selectedIds);
  const many = selectedIds.length > 1;
  const t = useT();
  const handle = strokeUnit * 7;

  const hallTip = tip(t("cad.hallResize.title"), t("cad.hallResize.body"));

  return (
    <g>
      {/*
       * Var hallen slutar, som en markering på golvet.
       *
       * Vägen hit gick via en streckad hårlinje, ett vitare golv och till
       * slut en hel byggnad med väggar — och byggnaden var för mycket. Det
       * som behövs är en tydlig linje som säger var lokalen tar slut, så
       * som en hallgräns målas på ett golv i verkligheten.
       *
       * Rutnätet ligger kvar innanför linjen och inte utanför: rastret är
       * golvet, och tillsammans med linjen räcker det.
       */}
      {/*
        Kundens planritning som underlag, under rastret. Den fångar inga
        klick: man ritar ovanpå den, och den flyttas och skalas i panelen.
      */}
      {underlay ? (
        <image
          href={underlay.src}
          x={underlay.x}
          y={underlay.y}
          width={underlay.widthMm}
          height={underlay.widthMm * underlay.aspect}
          opacity={underlay.opacity}
          preserveAspectRatio="none"
          pointerEvents="none"
        />
      ) : null}

      <g pointerEvents="none">
        <rect
          x={hallBox.x}
          y={hallBox.y}
          width={hallBox.l}
          height={hallBox.w}
          fill="url(#grid)"
        />
        <rect
          x={hallBox.x}
          y={hallBox.y}
          width={hallBox.l}
          height={hallBox.w}
          fill="none"
          stroke="#17202a"
          strokeWidth={strokeUnit * (dragging ? 5 : 3.6)}
          strokeOpacity={dragging ? 1 : 0.9}
        />
      </g>

      <OriginMark hallBox={hallBox} strokeUnit={strokeUnit} />

      <text
        x={hallBox.x}
        y={hallBox.y - 700}
        opacity={hideHallTitle ? 0 : 1}
        fontSize={strokeUnit * 16}
        fill="#17202a"
        fillOpacity="0.55"
        className="num"
      >
        {t("cad.hallTitle", {
          length: meters(hall.lengthMm),
          width: meters(hall.widthMm),
          height: meters(hall.clearHeightMm),
        })}
      </text>

      {/* Hallens kanter: dra för att ändra ytan direkt i ritningen. Under det
          ritade, så att en port i kanten går att ta tag i. */}
      {tool === "select" ? (
        <g>
          <rect
            x={hallBox.l - handle}
            y={0}
            width={handle * 2}
            height={hallBox.w}
            fill="transparent"
            style={{ cursor: "ew-resize" }}
            onPointerDown={(e) => onHallResize("x", e)}
            {...hallTip}
          />
          <rect
            x={0}
            y={hallBox.w - handle}
            width={hallBox.l}
            height={handle * 2}
            fill="transparent"
            style={{ cursor: "ns-resize" }}
            onPointerDown={(e) => onHallResize("y", e)}
            {...hallTip}
          />
          {(
            [
              ["x", hallBox.l, hallBox.w / 2, "ew-resize"],
              ["y", hallBox.l / 2, hallBox.w, "ns-resize"],
              ["xy", hallBox.l, hallBox.w, "nwse-resize"],
            ] as const
          ).map(([edge, x, y, cursor]) => (
            <rect
              key={edge}
              x={x - handle}
              y={y - handle}
              width={handle * 2}
              height={handle * 2}
              fill="#ffffff"
              stroke="#2f5f8a"
              strokeWidth={strokeUnit * 1.6}
              style={{ cursor }}
              onPointerDown={(e) => onHallResize(edge, e)}
              {...hallTip}
            />
          ))}
          <text
            x={hallBox.l / 2}
            y={hallBox.w + handle + strokeUnit * 16}
            textAnchor="middle"
            fontSize={strokeUnit * 13}
            fill="#2f5f8a"
            className="num"
            pointerEvents="none"
          >
            {meters(hall.lengthMm)} m
          </text>
          <text
            x={hallBox.l + handle + strokeUnit * 6}
            y={hallBox.w / 2 + strokeUnit * 22}
            fontSize={strokeUnit * 13}
            fill="#2f5f8a"
            className="num"
            pointerEvents="none"
          >
            {meters(hall.widthMm)} m
          </text>
        </g>
      ) : null}

      {drawn.map((d) => (
        <DrawnShape
          key={d.id}
          object={d}
          hallBox={hallBox}
          selected={selected.has(d.id)}
          strokeUnit={strokeUnit}
          onDown={onDrawnDown}
          tip={tip(
            d.name,
            objectOf(d)
              ? t(objectOf(d)!.hintKey)
              : t(`cad.drawn.${d.kind}`),
          )}
        />
      ))}

      {showZones
        ? layout.placements.flatMap((p) =>
            p.zones.map((z, i) => (
              <rect
                key={`${p.instanceId}-z${i}`}
                x={z.box.x}
                y={z.box.y}
                width={z.box.l}
                height={z.box.w}
                fill={z.type === "service" ? "url(#serviceHatch)" : "none"}
                stroke={z.type === "safety" ? "#b45309" : "#2f5f8a"}
                strokeOpacity="0.45"
                strokeWidth={strokeUnit}
                strokeDasharray={`${strokeUnit * 4} ${strokeUnit * 3}`}
                pointerEvents="none"
              />
            )),
          )
        : null}

      {layout.placements.map((p) => (
        <g
          key={p.instanceId}
          onPointerDown={(e) => onMachineDown(p, e)}
          onDoubleClick={() => onMachineDouble(p)}
          style={{ cursor: "grab" }}
        >
          <rect
            x={p.bbox.x}
            y={p.bbox.y}
            width={p.bbox.l}
            height={p.bbox.w}
            fill={fillFor(p)}
            stroke={strokeFor(p)}
            strokeWidth={strokeUnit * (selected.has(p.instanceId) ? 2.6 : 1.4)}
            strokeDasharray={
              p.aux ? `${strokeUnit * 6} ${strokeUnit * 4}` : undefined
            }
          />
          <TopViewImage placement={p} />
          <MachineLabel
            placement={p}
            strokeUnit={strokeUnit}
            label={labelFor(p)}
          />
        </g>
      ))}

      {showFlow ? <FlowArrows layout={layout} strokeUnit={strokeUnit} /> : null}

      {(() => {
        /*
         * Flera markerade: en ram runt allt, och vridhandtaget på ramen.
         * Gruppen vrids som en enhet kring sin mitt.
         */
        if (many) {
          const box = selectionBox(config, layout, selectedIds);
          if (!box) return null;
          return (
            <>
              <rect
                x={box.x - strokeUnit * 6}
                y={box.y - strokeUnit * 6}
                width={box.l + strokeUnit * 12}
                height={box.w + strokeUnit * 12}
                fill="none"
                stroke="#2f5f8a"
                strokeWidth={strokeUnit * 1.4}
                strokeDasharray={`${strokeUnit * 6} ${strokeUnit * 4}`}
                pointerEvents="none"
              />
              <TurnHandle
                box={box}
                strokeUnit={strokeUnit}
                onTurn={onTurnSelection}
                title={turnTitle}
              />
            </>
          );
        }
        const maskin = layout.placements.find(
          (p) => p.instanceId === selectedId,
        );
        if (maskin) {
          return (
            <>
              <TurnHandle
                box={maskin.bbox}
                strokeUnit={strokeUnit}
                onTurn={(steps) => onTurn(maskin.instanceId, steps)}
                title={turnTitle}
              />
              {/*
                Speglingen vid maskinen, under vridhandtaget. Att vrida och
                att spegla är samma slags handling — man ställer maskinen
                rätt i rummet — och de hör ihop där man ser den. Maskiner
                som inte går att spegla får inget handtag.
              */}
              {maskin.machine.mirrorable ? (
                <MirrorHandle
                  box={maskin.bbox}
                  strokeUnit={strokeUnit}
                  active={maskin.mirrored}
                  onMirror={() => onMirror(maskin.instanceId)}
                  title={mirrorTitle}
                />
              ) : null}
            </>
          );
        }
        const ritat = config.drawn.find((d) => d.id === selectedId);
        return ritat ? (
          <TurnHandle
            box={{ x: ritat.x, y: ritat.y, l: ritat.l, w: ritat.w }}
            strokeUnit={strokeUnit}
            onTurn={() => onTurnDrawn(ritat.id)}
            title={turnTitle}
          />
        ) : null;
      })()}

      {bounds.l > 0 ? (
        <g pointerEvents="none">
          <path
            d={`M${bounds.x} ${bounds.y - 2200}v900M${bounds.x + bounds.l} ${bounds.y - 2200}v900M${bounds.x} ${bounds.y - 1750}h${bounds.l}`}
            stroke="#17202a"
            strokeOpacity="0.45"
            strokeWidth={strokeUnit}
            fill="none"
          />
          <text
            x={bounds.x + bounds.l / 2}
            y={bounds.y - 2400}
            textAnchor="middle"
            fontSize={strokeUnit * 18}
            fill="#17202a"
            fillOpacity="0.7"
            className="num"
          >
            {meters(bounds.l)} m
          </text>
        </g>
      ) : null}

      <DiagnosticBadges
        layout={layout}
        strokeUnit={strokeUnit}
        project={(v) => v}
      />
    </g>
  );
}

/* ── Isometrisk vy ────────────────────────────────────────────────────── */

function DiagnosticBadges({
  layout,
  strokeUnit,
  project,
}: {
  layout: ReturnType<typeof useConfigStore.getState>["layout"];
  strokeUnit: number;
  project: (v: Vec2) => Vec2;
}) {
  const t = useT();

  const anchored = layout.diagnostics
    .filter((d) => d.anchor && d.severity !== "info")
    .slice(0, 8);
  /** Hur många brickor som redan sitter på samma punkt, så att nästa läggs under. */
  const stacked = new Map<string, number>();

  return (
    <g>
      {anchored.map((d, i) => {
        const isError = d.severity === "error";
        /*
         * Brickan sitter i maskinens övre vänstra hörn, på kanten, och säger
         * med ett kort ord vad det gäller: "Krock", "Kapacitet". Förut stod
         * regelkoden mitt på maskinen ("R-106"), och en testare läste den
         * som maskinens nummer. Koden är vår, inte kundens; den finns kvar
         * i anmärkningslistans tooltip.
         */
        const machine = layout.placements.find(
          (pl) => pl.instanceId === d.instanceIds[0],
        );
        const label = t(`rule.short.${d.code}`);
        const fontSize = strokeUnit * 8.5;
        const height = strokeUnit * 13;
        const width = fontSize * (0.62 * label.length + 2.2);
        const corner = machine
          ? { x: machine.bbox.x, y: machine.bbox.y - height / 2 }
          : { x: project(d.anchor!).x - width / 2, y: project(d.anchor!).y - height / 2 };
        const key = machine ? machine.instanceId : `${Math.round(corner.x)}:${Math.round(corner.y)}`;
        const offset = stacked.get(key) ?? 0;
        stacked.set(key, offset + width + strokeUnit * 2);
        const x = corner.x + offset;
        const y = corner.y;
        const icon = { x: x + fontSize * 0.75, y: y + height / 2 };
        return (
          <g key={`${d.code}-${i}`} pointerEvents="none" opacity={0.95}>
            <rect
              x={x}
              y={y}
              width={width}
              height={height}
              rx={strokeUnit * 2}
              fill={isError ? "#c8102e" : "#f2a900"}
              stroke={isError ? "#ffffff" : "#b45309"}
              strokeWidth={strokeUnit * 0.8}
            />
            {/* Fel: cirkel med kryss. Varning: triangel med utropstecken. */}
            {isError ? (
              <g>
                <circle cx={icon.x} cy={icon.y} r={fontSize * 0.45} fill="#ffffff" />
                <path
                  d={`M${icon.x - fontSize * 0.2} ${icon.y - fontSize * 0.2}l${fontSize * 0.4} ${fontSize * 0.4}M${icon.x + fontSize * 0.2} ${icon.y - fontSize * 0.2}l${-fontSize * 0.4} ${fontSize * 0.4}`}
                  stroke="#c8102e"
                  strokeWidth={strokeUnit * 1.1}
                />
              </g>
            ) : (
              <g>
                <path
                  d={`M${icon.x} ${icon.y - fontSize * 0.5}L${icon.x + fontSize * 0.5} ${icon.y + fontSize * 0.4}H${icon.x - fontSize * 0.5}Z`}
                  fill="#17202a"
                />
                <path
                  d={`M${icon.x} ${icon.y - fontSize * 0.18}v${fontSize * 0.3}`}
                  stroke="#f2a900"
                  strokeWidth={strokeUnit * 1}
                />
              </g>
            )}
            <text
              x={x + fontSize * 1.45}
              y={y + height / 2 + fontSize * 0.35}
              fontSize={fontSize}
              fill={isError ? "#ffffff" : "#17202a"}
            >
              {label}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * En bit av hallens rektangel som inte är golv: så ritas en L-, U- eller
 * T-formad hall och ett avfasat hörn.
 *
 * Biten ritas som det som ligger utanför hallen — samma bakgrund som runt
 * ritningen — och ytterväggen följer dess inre kanter. Hallens ram under
 * biten täcks över, så att formen läses som den är och inte som en
 * rektangel med en grå fläck i.
 */
const CANVAS_BG = "#e9eaec";

function HallCut({
  object,
  hallBox,
  selected,
  strokeUnit,
  onDown,
  tip,
}: {
  object: DrawnObject;
  hallBox: Box;
  selected: boolean;
  strokeUnit: number;
  onDown: (o: DrawnObject, e: React.PointerEvent) => void;
  tip: ReturnType<TipHandlers>;
}) {
  const wall = strokeUnit * 3.6;
  const eps = 1;
  const hx0 = hallBox.x;
  const hy0 = hallBox.y;
  const hx1 = hallBox.x + hallBox.l;
  const hy1 = hallBox.y + hallBox.w;
  const onBorder = (a: Vec2, b: Vec2) =>
    (Math.abs(a.x - b.x) < eps && (Math.abs(a.x - hx0) < eps || Math.abs(a.x - hx1) < eps)) ||
    (Math.abs(a.y - b.y) < eps && (Math.abs(a.y - hy0) < eps || Math.abs(a.y - hy1) < eps));

  const box = { x: object.x, y: object.y, l: object.l, w: object.w };
  const corners: Vec2[] = object.cut
    ? cutTriangle(box, object.cut)
    : [
        { x: box.x, y: box.y },
        { x: box.x + box.l, y: box.y },
        { x: box.x + box.l, y: box.y + box.w },
        { x: box.x, y: box.y + box.w },
      ];
  // Fyllningen sträcker sig ut över ramen där biten ligger mot den.
  const grow = (q: Vec2): Vec2 => ({
    x: Math.abs(q.x - hx0) < eps ? q.x - wall : Math.abs(q.x - hx1) < eps ? q.x + wall : q.x,
    y: Math.abs(q.y - hy0) < eps ? q.y - wall : Math.abs(q.y - hy1) < eps ? q.y + wall : q.y,
  });
  const fill = "M" + corners.map(grow).map((q) => `${q.x} ${q.y}`).join("L") + "Z";
  const edges = corners
    .map((a, i) => [a, corners[(i + 1) % corners.length]] as const)
    .filter(([a, b]) => !onBorder(a, b));

  return (
    <g style={{ cursor: "grab" }} onPointerDown={(e) => onDown(object, e)} {...tip}>
      <path d={fill} fill={CANVAS_BG} />
      {edges.map(([a, b], i) => (
        <line
          key={i}
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          stroke="#17202a"
          strokeOpacity={0.9}
          strokeWidth={wall}
          strokeLinecap="square"
        />
      ))}
      {selected ? (
        <path
          d={drawnPath(object)}
          fill="#2f5f8a"
          fillOpacity={0.06}
          stroke="#2f5f8a"
          strokeWidth={strokeUnit * 2}
          strokeDasharray={`${strokeUnit * 6} ${strokeUnit * 4}`}
        />
      ) : null}
    </g>
  );
}

/** Ett ritat objekt i planvyn. Varje typ har sitt eget uttryck. */
function DrawnShape({
  object,
  hallBox,
  selected,
  strokeUnit,
  onDown,
  tip,
}: {
  object: DrawnObject;
  hallBox: Box;
  selected: boolean;
  strokeUnit: number;
  onDown: (o: DrawnObject, e: React.PointerEvent) => void;
  tip: ReturnType<TipHandlers>;
}) {
  /*
   * Varje sorts objekt har sitt eget uttryck, och zonerna och de övriga
   * objekten hämtar sitt ur sina kataloger — se lib/drawnStyle. En ny sort
   * får sitt utseende utan en rad här.
   */
  const zone = object.kind === "zone" ? zoneDef(object.zone) : null;
  if (zone && (zone.id === "outside" || zone.id === "angled"))
    return (
      <HallCut
        object={object}
        hallBox={hallBox}
        selected={selected}
        strokeUnit={strokeUnit}
        onDown={onDown}
        tip={tip}
      />
    );
  const look = drawnLook(object);
  const style = {
    fill: look.pattern ? `url(#${look.pattern})` : look.fill,
    fillOpacity: look.pattern ? undefined : look.fillOpacity,
    stroke: look.stroke,
    dash: look.dashed ? `${strokeUnit * 6} ${strokeUnit * 4}` : undefined,
  };
  const thing = objectOf(object);

  const cx = object.x + object.l / 2;
  const cy = object.y + object.w / 2;
  const alongX = object.l >= object.w;

  /*
   * Höjd noll är en markering, inte en byggd vägg: så kommer väggarna ur en
   * uppläst kundritning. Den ritas som en streckad linje där väggen går, som
   * på ritningen den kommer ifrån — en fylld mur i planvyn påstår mer om
   * lokalen än underlaget gör.
   */
  const marked = object.kind === "wall" && object.h === 0;

  return (
    <g
      style={{ cursor: "grab" }}
      onPointerDown={(e) => onDown(object, e)}
      {...tip}
    >
      <path
        d={drawnPath(object)}
        fill={marked ? "#17202a" : style.fill}
        fillOpacity={marked ? 0.05 : style.fillOpacity}
        stroke={marked ? "none" : selected ? "#2f5f8a" : style.stroke}
        strokeOpacity={zone?.aisle ? 0.45 : 1}
        strokeWidth={strokeUnit * (selected ? 2.4 : 1.2)}
        strokeDasharray={style.dash}
      />
      {/* Truck och personal ritas som det de är, sedda uppifrån. */}
      {thing?.id === "truck" || thing?.id === "person" ? (
        <ObjectSymbol object={object} kind={thing.id} color={thing.stroke} />
      ) : null}
      {/* En pelare ritas med kryss, som på en bygglovsritning. */}
      {thing?.id === "pillar" ? (
        <path
          d={`M${object.x} ${object.y}l${object.l} ${object.w}M${object.x + object.l} ${object.y}l${-object.l} ${object.w}`}
          stroke="#ffffff"
          strokeWidth={strokeUnit}
          pointerEvents="none"
        />
      ) : null}

      {marked ? (
        <path
          d={
            alongX
              ? `M${object.x} ${cy}h${object.l}`
              : `M${cx} ${object.y}v${object.w}`
          }
          stroke={selected ? "#2f5f8a" : "#17202a"}
          strokeWidth={strokeUnit * (selected ? 2.6 : 1.8)}
          strokeDasharray={`${strokeUnit * 9} ${strokeUnit * 5}`}
          strokeLinecap="round"
          fill="none"
        />
      ) : null}

      {/* Porten ritas som en öppning: streckad tröskel tvärs väggen. */}
      {object.kind === "door" ? (
        <path
          d={
            alongX
              ? `M${object.x} ${cy}h${object.l}`
              : `M${cx} ${object.y}v${object.w}`
          }
          stroke="#2f5f8a"
          strokeWidth={strokeUnit * 2}
          strokeDasharray={`${strokeUnit * 4} ${strokeUnit * 3}`}
        />
      ) : null}

      {/*
        Zonen bär sitt namn i planen. Det är hela poängen med en zonkatalog:
        kunden ska kunna lägga in en lageryta, en operatörsplats och en
        elcentral i samma hall och se vilken som är vilken utan att markera
        dem en i taget. No-go-zonens raster talade förut för sig själv — men
        bara så länge det fanns en enda sorts yta utöver truckgatan.
      */}
      {object.kind === "object" &&
      thing?.id !== "pillar" &&
      thing?.id !== "truck" &&
      thing?.id !== "person" ? (
        <text
          x={cx}
          y={cy + strokeUnit * 4}
          textAnchor="middle"
          fontSize={strokeUnit * Math.min(12, Math.max(7, object.w / strokeUnit / 4))}
          fill={thing?.stroke ?? "#17202a"}
          stroke="#ffffff"
          strokeWidth={strokeUnit * 2}
          strokeLinejoin="round"
          paintOrder="stroke"
          className="num"
          pointerEvents="none"
        >
          {object.name.toUpperCase()}
        </text>
      ) : null}
      {object.kind === "zone" || object.kind === "door" ? (
        <text
          x={cx}
          y={
            object.kind === "door"
              ? object.y - strokeUnit * 5
              : cy + strokeUnit * 6
          }
          textAnchor="middle"
          fontSize={strokeUnit * (object.kind === "door" ? 13 : 16)}
          letterSpacing={strokeUnit}
          fill={
            object.kind === "door" ? "#2f5f8a" : (zone?.stroke ?? "#17202a")
          }
          fillOpacity={object.kind === "door" ? 1 : 0.75}
          /* Porten sitter i hallens vägg, och väggen är mörk. Stödkanten
             gör namnet läsbart både på väggen och på golvet. */
          stroke="#ffffff"
          strokeWidth={strokeUnit * 2.6}
          strokeLinejoin="round"
          paintOrder="stroke"
          className="num"
          pointerEvents="none"
        >
          {object.name.toUpperCase()}
        </text>
      ) : null}
    </g>
  );
}

/** Utkastet medan man drar, med måttet utskrivet. */
function DraftShape({
  draft,
  strokeUnit,
}: {
  draft: NonNullable<Draft>;
  strokeUnit: number;
}) {
  const { box } = draft;
  const alongX = box.l >= box.w;
  const label =
    draft.kind === "wall" || draft.kind === "door"
      ? `${meters(alongX ? box.l : box.w)} m`
      : `${meters(box.l)} × ${meters(box.w)} m`;
  const center = { x: box.x + box.l / 2, y: box.y + box.w / 2 };

  return (
    <g pointerEvents="none">
      <rect
        x={box.x}
        y={box.y}
        width={box.l}
        height={box.w}
        fill="#2f5f8a"
        fillOpacity="0.12"
        stroke="#2f5f8a"
        strokeWidth={strokeUnit * 2}
        strokeDasharray={`${strokeUnit * 6} ${strokeUnit * 4}`}
      />
      <rect
        x={center.x - strokeUnit * 32}
        y={center.y - strokeUnit * 12}
        width={strokeUnit * 64}
        height={strokeUnit * 20}
        fill="#ffffff"
        stroke="#2f5f8a"
        strokeWidth={strokeUnit}
      />
      <text
        x={center.x}
        y={center.y + strokeUnit * 2}
        textAnchor="middle"
        fontSize={strokeUnit * 13}
        fill="#17202a"
        className="num"
      >
        {label}
      </text>
    </g>
  );
}

/**
 * Portens fria mått till närmaste vägg åt båda håll, utritat som måttlinjer
 * längs väggen. Uppdateras medan porten ritas eller dras.
 */
function DoorDimensions({
  clearance,
  strokeUnit,
}: {
  clearance: NonNullable<ReturnType<typeof doorClearance>>;
  strokeUnit: number;
}) {
  const { alongX, lineAt, from, to, before, after } = clearance;
  const offset = WALL_THICKNESS_MM + strokeUnit * 22;
  const tick = strokeUnit * 6;

  const dimension = (a: number, b: number, value: number, key: string) => {
    if (value <= 0) return null;
    const at = lineAt - offset;
    const p = (along: number, across: number) =>
      alongX ? { x: along, y: across } : { x: across, y: along };
    const s = p(a, at);
    const e = p(b, at);
    const label = p((a + b) / 2, at);
    const w = strokeUnit * 62;
    const h = strokeUnit * 18;
    return (
      <g key={key}>
        <line
          x1={s.x}
          y1={s.y}
          x2={e.x}
          y2={e.y}
          stroke="#2f5f8a"
          strokeWidth={strokeUnit * 1.2}
        />
        {[s, e].map((q, i) => (
          <line
            key={i}
            x1={alongX ? q.x : q.x - tick}
            y1={alongX ? q.y - tick : q.y}
            x2={alongX ? q.x : q.x + tick}
            y2={alongX ? q.y + tick : q.y}
            stroke="#2f5f8a"
            strokeWidth={strokeUnit * 1.2}
          />
        ))}
        <rect
          x={label.x - w / 2}
          y={label.y - h / 2}
          width={w}
          height={h}
          fill="#2f5f8a"
        />
        <text
          x={label.x}
          y={label.y + strokeUnit * 4.5}
          textAnchor="middle"
          fontSize={strokeUnit * 12}
          fill="#ffffff"
          className="num"
        >
          {meters(value, 2)} m
        </text>
      </g>
    );
  };

  return (
    <g pointerEvents="none">
      {dimension(from - before, from, before, "before")}
      {dimension(to, to + after, after, "after")}
    </g>
  );
}

function MeasureLine({
  measure,
  strokeUnit,
}: {
  measure: NonNullable<Measure>;
  strokeUnit: number;
}) {
  const a = measure.from;
  const b = measure.to;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const u = strokeUnit;

  return (
    <g pointerEvents="none">
      <line
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        stroke="#2f5f8a"
        strokeWidth={u * 1.6}
        strokeDasharray={measure.done ? `${u * 6} ${u * 3}` : undefined}
      />
      <circle cx={a.x} cy={a.y} r={u * 3} fill="#2f5f8a" />
      <circle cx={b.x} cy={b.y} r={u * 3} fill="#2f5f8a" />
      {/* En fyrkant runt änden när den fäst i ett hörn. */}
      {measure.snapFrom === "corner" ? (
        <rect x={a.x - u * 7} y={a.y - u * 7} width={u * 14} height={u * 14} fill="none" stroke="#2f5f8a" strokeWidth={u * 1.4} />
      ) : null}
      {measure.snapTo === "corner" ? (
        <rect x={b.x - u * 7} y={b.y - u * 7} width={u * 14} height={u * 14} fill="none" stroke="#2f5f8a" strokeWidth={u * 1.4} />
      ) : null}
      {measure.done ? null : (
        <>
          <rect
            x={mid.x - u * 62}
            y={mid.y - u * 14}
            width={u * 124}
            height={u * 20}
            fill="#ffffff"
            stroke="#2f5f8a"
            strokeWidth={u}
          />
          <text
            x={mid.x}
            y={mid.y}
            textAnchor="middle"
            fontSize={u * 14}
            fill="#17202a"
            className="num"
          >
            {meters(dimensionLength(measure))} m · {Math.round(angleDeg(a, b) % 180)}°
          </text>
        </>
      )}
    </g>
  );
}

/**
 * Notisen när en mätning är klar: längden, en rad om vad som mäts och två
 * tydliga val — spara måttet på ritningen eller ta bort det. Kommentarfältet
 * har fokus direkt, så att man kan skriva och trycka Enter utan att ta musen.
 */
function MeasureNotice({
  lengthMm,
  at,
  full,
  onSave,
  onDiscard,
}: {
  lengthMm: number;
  at?: { x: number; y: number };
  /** Ritningen rymmer inga fler mått. */
  full: boolean;
  onSave: (note: string) => void;
  onDiscard: () => void;
}) {
  const t = useT();
  const [note, setNote] = useState("");
  const width = 280;
  // Under måttets mitt, men aldrig utanför ritytan.
  const style: React.CSSProperties = at
    ? {
        left: `clamp(8px, ${at.x - width / 2}px, calc(100% - ${width + 8}px))`,
        top: `min(${at.y + 18}px, calc(100% - 170px))`,
      }
    : { left: "50%", top: 64, transform: "translateX(-50%)" };

  return (
    <div
      role="dialog"
      aria-label={t("dim.noticeTitle")}
      className="absolute z-30 border border-accent bg-white p-3 shadow-lg"
      style={{ width, ...style }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="mb-2 flex items-baseline justify-between">
        <span className="kicker">{t("dim.noticeTitle")}</span>
        <span className="num text-xl">{meters(lengthMm, 2)} m</span>
      </div>
      <label className="mb-3 block">
        <span className="kicker mb-1 block">{t("dim.note")}</span>
        <input
          autoFocus
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t("dim.notePlaceholder")}
          maxLength={200}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !full) onSave(note);
            if (e.key === "Escape") onDiscard();
          }}
          className="w-full border border-divider bg-white px-2 py-1 text-sm outline-none focus:border-accent"
        />
      </label>
      <div className="flex gap-2">
        <button
          onClick={() => onSave(note)}
          disabled={full}
          className="flex-1 border border-ink bg-ink px-3 py-1.5 text-sm text-paper hover:bg-steel disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t("dim.saveMeasure")}
        </button>
        <button
          onClick={onDiscard}
          className="border border-divider px-3 py-1.5 text-sm hover:border-danger hover:text-danger"
        >
          {t("dim.discard")}
        </button>
      </div>
      <p className={`mt-2 text-[10px] ${full ? "text-warn" : "text-muted"}`}>
        {full ? t("dim.full", { max: MAX_DIMENSIONS }) : t("dim.noticeKeys")}
      </p>
    </div>
  );
}

/**
 * Ett sparat mått som måttlinje: tvärstreck i ändarna och längden mitt på,
 * med kommentaren under. Markerat får det handtag i ändarna som går att dra.
 */
function DimensionLine({
  dimension,
  selected,
  strokeUnit,
  onDown,
  tip,
  interactive,
}: {
  dimension: Dimension;
  selected: boolean;
  /** Bara med markeringsverktyget — annars går det inte att mäta eller rita från ett befintligt mått. */
  interactive: boolean;
  strokeUnit: number;
  onDown: (end: "from" | "to" | null, e: React.PointerEvent) => void;
  tip: ReturnType<TipHandlers>;
}) {
  const { from: a, to: b } = dimension;
  const u = strokeUnit;
  const length = dimensionLength(dimension);
  const colour = selected ? "#2f5f8a" : "#1d2d3d";
  // Enhetsvektor längs måttet och vinkelrätt mot det, för tvärstrecken.
  const v =
    length > 0
      ? { x: (b.x - a.x) / length, y: (b.y - a.y) / length }
      : { x: 1, y: 0 };
  const n = { x: -v.y, y: v.x };
  const tick = u * 6;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const label = `${meters(length, 2)} m`;
  const width = u * (label.length * 6.4 + 8);

  return (
    <g pointerEvents={interactive ? undefined : "none"}>
      <g
        style={{ cursor: "pointer" }}
        onPointerDown={(e) => onDown(null, e)}
        {...tip}
      >
        {/* Bred osynlig linje så att måttet går att träffa. */}
        <line
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          stroke="transparent"
          strokeWidth={u * 10}
        />
        <line
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          stroke={colour}
          strokeWidth={u * (selected ? 1.8 : 1.2)}
        />
        {[a, b].map((p, i) => (
          <line
            key={i}
            x1={p.x - n.x * tick + v.x * tick * 0.6}
            y1={p.y - n.y * tick + v.y * tick * 0.6}
            x2={p.x + n.x * tick - v.x * tick * 0.6}
            y2={p.y + n.y * tick - v.y * tick * 0.6}
            stroke={colour}
            strokeWidth={u * 1.4}
          />
        ))}
        <rect
          x={mid.x - width / 2}
          y={mid.y - u * 9}
          width={width}
          height={u * 16}
          fill="#ffffff"
          stroke={colour}
          strokeWidth={u * 0.8}
        />
        <text
          x={mid.x}
          y={mid.y + u * 3.5}
          textAnchor="middle"
          fontSize={u * 11}
          fill={colour}
          className="num"
        >
          {label}
        </text>
        {dimension.note ? (
          <text
            x={mid.x}
            y={mid.y + u * 19}
            textAnchor="middle"
            fontSize={u * 9.5}
            fill={colour}
            fillOpacity="0.85"
          >
            {dimension.note.length > 40
              ? `${dimension.note.slice(0, 39)}…`
              : dimension.note}
          </text>
        ) : null}
      </g>
      {selected
        ? (["from", "to"] as const).map((end) => (
            <circle
              key={end}
              cx={dimension[end].x}
              cy={dimension[end].y}
              r={u * 4.5}
              fill="#ffffff"
              stroke="#2f5f8a"
              strokeWidth={u * 1.6}
              style={{ cursor: "move" }}
              onPointerDown={(e) => onDown(end, e)}
            />
          ))
        : null}
    </g>
  );
}


/** Markeringsrutan: heldragen åt höger (helt inuti), streckad åt vänster (nuddar). */
function MarqueeBox({
  marquee,
  strokeUnit,
}: {
  marquee: NonNullable<Marquee>;
  strokeUnit: number;
}) {
  const { from, to } = marquee;
  const crossing = to.x < from.x;
  return (
    <rect
      x={Math.min(from.x, to.x)}
      y={Math.min(from.y, to.y)}
      width={Math.abs(to.x - from.x)}
      height={Math.abs(to.y - from.y)}
      fill="#2f5f8a"
      fillOpacity={0.08}
      stroke="#2f5f8a"
      strokeWidth={strokeUnit * 1.2}
      strokeDasharray={crossing ? `${strokeUnit * 5} ${strokeUnit * 3}` : undefined}
      pointerEvents="none"
    />
  );
}

/**
 * Flödesriktningen: en pil genom varje maskin, från ingången till utgången.
 *
 * Flödespilarna togs bort i november: de ritades per port, trettio pilar
 * ovanpå en linje med femton maskiner. Nya testare saknade ändå att se åt
 * vilket håll paketen går. Nu är det en pil per maskin, tunn och i
 * accentfärg, och den går att släcka (P). En maskin som vänder flödet får
 * en knäck i mitten, så att även ett hörn läses rätt.
 */
function FlowArrows({
  layout,
  strokeUnit,
}: {
  layout: ReturnType<typeof useConfigStore.getState>["layout"];
  strokeUnit: number;
}) {
  const u = strokeUnit;
  return (
    <g pointerEvents="none">
      {layout.placements.map((p) => {
        if (p.aux) return null;
        const centre = {
          x: p.bbox.x + p.bbox.l / 2,
          y: p.bbox.y + p.bbox.w / 2,
        };
        const input = p.ports.find((x) => x.role === "in");
        const output = p.ports.find((x) => x.role === "out");
        let points: Vec2[];
        if (input && output) {
          points =
            input.dir === output.dir
              ? [input.pos, output.pos]
              : [input.pos, centre, output.pos];
        } else {
          // Utan portar: längs maskinens längdriktning, genom mitten.
          const dir = DIR_VEC[
            transformDir("x+", { rotation: p.rotation, mirrored: p.mirrored })
          ];
          const half =
            (Math.abs(dir.x) * p.bbox.l + Math.abs(dir.y) * p.bbox.w) * 0.35;
          points = [
            { x: centre.x - dir.x * half, y: centre.y - dir.y * half },
            { x: centre.x + dir.x * half, y: centre.y + dir.y * half },
          ];
        }
        const last = points[points.length - 1];
        const prev = points[points.length - 2];
        const len = Math.hypot(last.x - prev.x, last.y - prev.y) || 1;
        const v = { x: (last.x - prev.x) / len, y: (last.y - prev.y) / len };
        const n = { x: -v.y, y: v.x };
        const head = u * 9;
        const tip = last;
        const base = { x: tip.x - v.x * head, y: tip.y - v.y * head };
        return (
          <g key={p.instanceId}>
            <polyline
              points={[...points.slice(0, -1), base]
                .map((q) => `${q.x},${q.y}`)
                .join(" ")}
              fill="none"
              stroke="#ffffff"
              strokeWidth={u * 4}
              strokeOpacity={0.8}
              strokeLinejoin="round"
            />
            <polyline
              points={[...points.slice(0, -1), base]
                .map((q) => `${q.x},${q.y}`)
                .join(" ")}
              fill="none"
              stroke="#2f5f8a"
              strokeWidth={u * 1.8}
              strokeLinejoin="round"
            />
            <path
              d={`M${tip.x} ${tip.y}L${base.x + (n.x * head) / 2} ${base.y + (n.y * head) / 2}L${base.x - (n.x * head) / 2} ${base.y - (n.y * head) / 2}Z`}
              fill="#2f5f8a"
              stroke="#ffffff"
              strokeWidth={u * 0.8}
            />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Vridhandtaget på den markerade maskinen.
 *
 * Vridningen låg bara i inspektorn, som fyra gradknappar längst ut till
 * höger. Man tittade bort från ritningen för att ändra något man ser i den.
 * Handtaget sitter i stället på maskinen: ett klick är ett kvarts varv
 * medurs, skift-klick moturs. Samma sak går med tangenten R.
 *
 * Tecknet är samma som inspektorns, hämtat ur ui.tsx och skalat in i
 * hallens koordinater — inte en egen båge ritad på fri hand. Ringen ligger
 * på vit botten så handtaget syns också över en ritad zon.
 */
function TurnHandle({
  box,
  strokeUnit,
  onTurn,
  title,
}: {
  box: Box;
  strokeUnit: number;
  onTurn: (steps: number) => void;
  title: string;
}) {
  const r = strokeUnit * 12;
  // Utanför hörnet, så det aldrig ligger över ytan man drar i.
  const cx = box.x + box.l + r * 1.15;
  const cy = box.y - r * 1.15;
  /*
   * Ikonen är ritad i ett rutnät på 24 med bågens mitt i (12, 12) och en
   * radie på 7. Skalan sätts efter bågen, inte efter rutnätet: annars blir
   * tecknet en liten krumelur mitt i en stor ring.
   */
  const scale = (r * 1.25) / 14;

  return (
    <g
      style={{ cursor: "pointer" }}
      onPointerDown={(e) => {
        // Utan detta börjar ett drag av maskinen under handtaget.
        e.stopPropagation();
        onTurn(e.shiftKey ? -1 : 1);
      }}
    >
      <title>{title}</title>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#fff"
        stroke="#1d2d3d"
        strokeWidth={strokeUnit * 1.2}
      />
      <g
        transform={`translate(${cx} ${cy}) scale(${scale}) translate(-12 -12)`}
        fill="none"
        stroke="#1d2d3d"
        strokeWidth={(strokeUnit * 1.3) / scale}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={ROTATE_ARC} />
        <path d={ROTATE_TIP} />
      </g>
    </g>
  );
}

/**
 * Speglingen vid maskinen, som vridhandtaget men ett steg ner.
 *
 * Handlingen fanns bara som en ikon utan text i inspektorns rotationsrad.
 * Den som inte redan visste vad den gjorde hittade den aldrig — och det är
 * den enda åtgärden i verktyget som avgör vilken sida pulpeten står på.
 * Här står den där man arbetar, och tecknet är samma som i inspektorn.
 * Ringen fylls när maskinen är speglad, så läget går att läsa av i planen.
 */
function MirrorHandle({
  box,
  strokeUnit,
  active,
  onMirror,
  title,
}: {
  box: Box;
  strokeUnit: number;
  active: boolean;
  onMirror: () => void;
  title: string;
}) {
  const r = strokeUnit * 12;
  const cx = box.x + box.l + r * 1.15;
  const cy = box.y - r * 1.15 + r * 2.6;
  const scale = (r * 1.25) / 14;

  return (
    <g
      style={{ cursor: "pointer" }}
      onPointerDown={(e) => {
        e.stopPropagation();
        onMirror();
      }}
    >
      <title>{title}</title>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={active ? "#2f5f8a" : "#fff"}
        stroke="#1d2d3d"
        strokeWidth={strokeUnit * 1.2}
      />
      <g
        transform={`translate(${cx} ${cy}) scale(${scale}) translate(-12 -12)`}
        fill="none"
        stroke={active ? "#ffffff" : "#1d2d3d"}
        strokeWidth={(strokeUnit * 1.3) / scale}
        strokeLinejoin="round"
      >
        <path d="M12 3v18" strokeDasharray="2 2.5" />
        <path d="M9 7 4 12l5 5z" />
        <path d="M15 7l5 5-5 5z" />
      </g>
    </g>
  );
}

/** Positionsnumret, på en liten platta så att det går att läsa ovanpå modellbilden. */
function MachineLabel({
  placement,
  strokeUnit,
  label,
}: {
  placement: Placement;
  strokeUnit: number;
  label: string;
}) {
  const size = strokeUnit * (placement.aux ? 14 : 20);
  const cx = placement.bbox.x + placement.bbox.l / 2;
  const cy = placement.bbox.y + placement.bbox.w / 2;
  const hasModel = !!placement.machine.model?.glb;
  return (
    <g pointerEvents="none">
      {hasModel ? (
        <rect
          x={cx - size * 0.55 * Math.max(1, label.length * 0.6)}
          y={cy - size * 0.65}
          width={size * 1.1 * Math.max(1, label.length * 0.6)}
          height={size * 1.2}
          rx={size * 0.2}
          fill="#ffffff"
          fillOpacity="0.85"
        />
      ) : null}
      <text
        x={cx}
        y={cy + size * 0.35}
        textAnchor="middle"
        fontSize={size}
        fill="#17202a"
        className="num"
      >
        {label}
      </text>
    </g>
  );
}

/**
 * Vad de streckade ytorna runt maskinerna betyder. Testarna förstod inte
 * dem; nu står förklaringen i hörnet så länge maskinzonerna visas.
 */
function ZoneLegend({ types }: { types: string[] }) {
  const t = useT();
  // Ihopfälld från början, så att den inte täcker hallens hörn; rubriken
  // frågar det testarna undrade. Läget sparas.
  const [open, setOpenState] = useState(false);
  useEffect(() => {
    try {
      setOpenState(localStorage.getItem("inkab.zoneLegend.v1") === "open");
    } catch {
      /* inget sparat */
    }
  }, []);
  const setOpen = (f: (o: boolean) => boolean) =>
    setOpenState((o) => {
      const next = f(o);
      try {
        localStorage.setItem("inkab.zoneLegend.v1", next ? "open" : "closed");
      } catch {
        /* privat läge */
      }
      return next;
    });
  const rows: { type: string; swatch: React.ReactNode }[] = [
    {
      type: "clearance",
      swatch: (
        <rect x="1" y="1" width="22" height="12" fill="none" stroke="#2f5f8a" strokeOpacity="0.7" strokeDasharray="3 2" />
      ),
    },
    {
      type: "service",
      swatch: (
        <rect x="1" y="1" width="22" height="12" fill="url(#legendHatch)" stroke="#2f5f8a" strokeOpacity="0.7" strokeDasharray="3 2" />
      ),
    },
    {
      type: "safety",
      swatch: (
        <rect x="1" y="1" width="22" height="12" fill="none" stroke="#b45309" strokeOpacity="0.8" strokeDasharray="3 2" />
      ),
    },
    {
      type: "pit",
      swatch: (
        <rect x="1" y="1" width="22" height="12" fill="none" stroke="#2f5f8a" strokeOpacity="0.7" strokeDasharray="3 2" />
      ),
    },
  ].filter((r) => types.includes(r.type));
  if (rows.length === 0) return null;
  return (
    <div className="absolute bottom-12 left-2 z-10 max-w-[300px] border border-divider bg-white/95 text-[11px] shadow-sm">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-2 py-1 text-left"
      >
        <span className="flex items-center gap-1.5">
          <svg width="18" height="10" aria-hidden>
            <rect x="1" y="1" width="16" height="8" fill="none" stroke="#2f5f8a" strokeDasharray="3 2" />
          </svg>
          <span>{t(open ? "legend.zones.title" : "legend.zones.question")}</span>
        </span>
        <span className="text-muted">{open ? "▾" : "▸"}</span>
      </button>
      {open ? (
        <div className="space-y-1.5 border-t border-divider px-2 py-1.5">
          <svg width="0" height="0" className="absolute">
            <defs>
              <pattern id="legendHatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="4" stroke="#2f5f8a" strokeOpacity="0.5" strokeWidth="1" />
              </pattern>
            </defs>
          </svg>
          {rows.map((r) => (
            <div key={r.type} className="flex items-start gap-2">
              <svg width="24" height="14" className="mt-0.5 flex-none" aria-hidden>
                {r.swatch}
              </svg>
              <span className="leading-snug">
                <strong className="font-medium">{t(`legend.zones.${r.type}`)}</strong>{" "}
                <span className="text-muted">{t(`legend.zones.${r.type}.d`)}</span>
              </span>
            </div>
          ))}
          <p className="text-muted">{t("legend.zones.toggle")}</p>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Fabriksnollan: nedre vänstra hörnet, med X åt höger och Y uppåt. Alla
 * positioner som visas och skrivs in räknas härifrån (se lib/coords).
 */
function OriginMark({ hallBox, strokeUnit }: { hallBox: Box; strokeUnit: number }) {
  const u = strokeUnit;
  const o = { x: hallBox.x, y: hallBox.y + hallBox.w };
  const len = u * 60;
  const head = u * 7;
  const color = "#1d2d3d";
  return (
    <g pointerEvents="none" aria-label="0,0">
      <line x1={o.x} y1={o.y} x2={o.x + len} y2={o.y} stroke={color} strokeWidth={u * 1.6} />
      <path
        d={`M${o.x + len + head} ${o.y}L${o.x + len} ${o.y - head * 0.6}L${o.x + len} ${o.y + head * 0.6}Z`}
        fill={color}
      />
      <line x1={o.x} y1={o.y} x2={o.x} y2={o.y - len} stroke={color} strokeWidth={u * 1.6} />
      <path
        d={`M${o.x} ${o.y - len - head}L${o.x - head * 0.6} ${o.y - len}L${o.x + head * 0.6} ${o.y - len}Z`}
        fill={color}
      />
      <circle cx={o.x} cy={o.y} r={u * 4} fill="#ffffff" stroke={color} strokeWidth={u * 1.6} />
      <circle cx={o.x} cy={o.y} r={u * 1.6} fill={color} />
      <text x={o.x + len + head * 1.6} y={o.y + u * 3} fontSize={u * 10} fill={color} className="num">
        X
      </text>
      <text x={o.x - u * 3} y={o.y - len - head * 1.8} fontSize={u * 10} fill={color} className="num">
        Y
      </text>
      <text x={o.x - u * 6} y={o.y + u * 14} fontSize={u * 9} fill={color} textAnchor="end" className="num">
        0,0
      </text>
    </g>
  );
}

/** Hjälplinjerna och portmarkeringen medan en maskin snäpper fast. */
function SnapGuides({ guides, strokeUnit }: { guides: SnapGuide[]; strokeUnit: number }) {
  const u = strokeUnit;
  return (
    <g pointerEvents="none">
      {guides.map((g, i) =>
        g.kind === "line" ? (
          <line
            key={i}
            x1={g.from.x}
            y1={g.from.y}
            x2={g.to.x}
            y2={g.to.y}
            stroke="#d0247a"
            strokeWidth={u * 1.2}
            strokeDasharray={`${u * 5} ${u * 3}`}
          />
        ) : (
          <g key={i}>
            <circle cx={g.at.x} cy={g.at.y} r={u * 9} fill="#d0247a" fillOpacity="0.15" stroke="#d0247a" strokeWidth={u * 1.5} />
            <circle cx={g.at.x} cy={g.at.y} r={u * 2.5} fill="#d0247a" />
          </g>
        ),
      )}
    </g>
  );
}

/** Maskinens längdriktning i planen. +90° är medurs, y nedåt. */
function lengthDir(rotation: number): Vec2 {
  const r = ((rotation % 360) + 360) % 360;
  if (r === 90) return { x: 0, y: 1 };
  if (r === 180) return { x: -1, y: 0 };
  if (r === 270) return { x: 0, y: -1 };
  return { x: 1, y: 0 };
}

/** Handtaget i maskinens bortre ände som drar ut längden. */
function LengthHandle({
  placement,
  strokeUnit,
  title,
  onDown,
}: {
  placement: Placement;
  strokeUnit: number;
  title: string;
  onDown: (e: React.PointerEvent) => void;
}) {
  const u = strokeUnit;
  const b = placement.bbox;
  const d = lengthDir(placement.rotation);
  /*
   * Mitt på änden, utom när änden är högerkanten: där sitter vrid- och
   * spegelhandtagen, och då flyttas längdhandtaget ned förbi dem.
   */
  const at = {
    x: d.x > 0 ? b.x + b.l : d.x < 0 ? b.x : b.x + b.l / 2,
    y:
      d.y > 0
        ? b.y + b.w
        : d.y < 0
          ? b.y
          : d.x > 0
            ? Math.max(b.y + b.w / 2, b.y + u * 38)
            : b.y + b.w / 2,
  };
  const size = u * 12;
  const arrow = u * 9;
  return (
    <g
      onPointerDown={onDown}
      style={{ cursor: d.x !== 0 ? "ew-resize" : "ns-resize" }}
    >
      <title>{title}</title>
      <rect
        x={at.x - size / 2}
        y={at.y - size / 2}
        width={size}
        height={size}
        fill="#ffffff"
        stroke="#2f5f8a"
        strokeWidth={u * 1.8}
      />
      <path
        d={
          d.x !== 0
            ? `M${at.x - arrow * 0.35} ${at.y}h${arrow * 0.7}M${at.x - arrow * 0.35} ${at.y}l${arrow * 0.2} ${-arrow * 0.2}M${at.x - arrow * 0.35} ${at.y}l${arrow * 0.2} ${arrow * 0.2}M${at.x + arrow * 0.35} ${at.y}l${-arrow * 0.2} ${-arrow * 0.2}M${at.x + arrow * 0.35} ${at.y}l${-arrow * 0.2} ${arrow * 0.2}`
            : `M${at.x} ${at.y - arrow * 0.35}v${arrow * 0.7}M${at.x} ${at.y - arrow * 0.35}l${-arrow * 0.2} ${arrow * 0.2}M${at.x} ${at.y - arrow * 0.35}l${arrow * 0.2} ${arrow * 0.2}M${at.x} ${at.y + arrow * 0.35}l${-arrow * 0.2} ${-arrow * 0.2}M${at.x} ${at.y + arrow * 0.35}l${arrow * 0.2} ${-arrow * 0.2}`
        }
        stroke="#2f5f8a"
        strokeWidth={u * 1.3}
        fill="none"
      />
    </g>
  );
}

/** Fyra hörnhandtag på det markerade ritade objektet. */
function ResizeHandles({
  object,
  strokeUnit,
  title,
  onDown,
}: {
  object: DrawnObject;
  strokeUnit: number;
  title: string;
  onDown: (corner: "nw" | "ne" | "se" | "sw", e: React.PointerEvent) => void;
}) {
  const size = strokeUnit * 10;
  const corners = [
    { id: "nw", x: object.x, y: object.y, cursor: "nwse-resize" },
    { id: "ne", x: object.x + object.l, y: object.y, cursor: "nesw-resize" },
    { id: "se", x: object.x + object.l, y: object.y + object.w, cursor: "nwse-resize" },
    { id: "sw", x: object.x, y: object.y + object.w, cursor: "nesw-resize" },
  ] as const;
  return (
    <g>
      {corners.map((c) => (
        <rect
          key={c.id}
          x={c.x - size / 2}
          y={c.y - size / 2}
          width={size}
          height={size}
          fill="#ffffff"
          stroke="#2f5f8a"
          strokeWidth={strokeUnit * 1.8}
          style={{ cursor: c.cursor }}
          onPointerDown={(e) => onDown(c.id, e)}
        >
          <title>{title}</title>
        </rect>
      ))}
    </g>
  );
}

