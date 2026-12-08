import {
  BUILTIN_LIBRARY,
  CATEGORY_ORDER,
  getMachine,
  type MachineLibrary,
} from "./library";
import {
  boxCenter,
  boxContains,
  boxesOverlap,
  boxHitsPolygon,
  cutTriangle,
  overlapAreaMm2,
  segmentIntersectsBox,
  unionBox,
} from "./geometry";
import type { SolveOutput } from "./solver";
import { CONNECT_REACH_MM, findConnections, isLinked } from "./connections";
import type { Box, Configuration, Diagnostic, Placement } from "./types";
import { translate } from "./i18n/translate";
import { blocksMachines } from "./zones";
import { requiredLengthMm } from "./packageLength";
import { productGiven } from "./product";

/** Textslagning på kundens språk. Se lib/i18n. */
export type Translate = (
  key: string,
  vars?: Record<string, string | number>,
) => string;

const m = (mm: number) => (mm / 1000).toFixed(1).replace(".", ",");

/** Tolerans för höjdskillnad mellan sammankopplade portar, mm. */
const PORT_LEVEL_TOLERANCE_MM = 20;
/** Maskiner får nudda varandra; överlapp under detta ignoreras, mm. */
const TOUCH_TOLERANCE_MM = 30;
/**
 * Hur djupt två maskiner som hänger ihop får gå in i varandra, mm.
 *
 * Maskinerna dras med 250 mm snapp, men deras mått är sällan jämna
 * kvartsmetrar. Den som ställer två maskiner kant i kant får därför antingen
 * ett glapp eller ett överlapp på upp till ett snappsteg — och överlappet blev
 * en krock. Mellan maskiner som för paket mellan sig är det kant i kant.
 */
const LINKED_TOUCH_MM = 300;
/** Hur nära slutpunkten linjen måste sluta innan det räknas som avvikelse, mm. */
const END_POINT_TOLERANCE_MM = 500;
/** Minsta rimliga bredd på en truckgata, mm. */
const MIN_TRUCK_WIDTH_MM = 3500;
/** Hur nära en port truckgatan ska ligga för att räknas som ansluten, mm. */
const DOOR_REACH_MM = 1500;

/**
 * Zonen kapad vid maskinens egna ändar.
 *
 * En maskinzon är fritt utrymme, men inte lika åt alla håll: framåt och bakåt
 * är den kopplingsytan — där står nästa maskin i linjen, och det är så en
 * anläggning byggs. Åt sidorna är den åtkomst, och där är ett hinder ett
 * hinder. Katalogen säger samma sak i siffror: fram och bak är 600–1000 mm,
 * vänster och höger 1000–2200. Servicezonerna ligger uteslutande längs
 * långsidorna.
 *
 * Förut visste solvern vilka maskiner som satt ihop port mot port och undantog
 * dem. Med fri placering finns ingen kedja att fråga, och utan den blev varje
 * granne ett intrång: en helt vanlig linje gav åtta fel och fyra varningar.
 * Geometrin räcker för att skilja ändarna från sidorna.
 */
function sidesOnly(zone: Box, p: Placement): Box {
  const alongX =
    Math.abs(p.bbox.l - p.size.lengthMm) < Math.abs(p.bbox.w - p.size.lengthMm);
  if (alongX) {
    const x = Math.max(zone.x, p.bbox.x);
    return {
      x,
      y: zone.y,
      l: Math.max(0, Math.min(zone.x + zone.l, p.bbox.x + p.bbox.l) - x),
      w: zone.w,
    };
  }
  const y = Math.max(zone.y, p.bbox.y);
  return {
    x: zone.x,
    y,
    l: zone.l,
    w: Math.max(0, Math.min(zone.y + zone.w, p.bbox.y + p.bbox.w) - y),
  };
}

function hallBox(config: Configuration): Box {
  return { x: 0, y: 0, l: config.hall.lengthMm, w: config.hall.widthMm };
}

/**
 * Regelverket. Varje regel är deterministisk och körs på solverns utdata —
 * ingen av dem är hårdkodad text, alla räknas fram ur geometrin.
 */
export function runRules(
  config: Configuration,
  layout: SolveOutput,
  library: MachineLibrary = BUILTIN_LIBRARY,
  /*
   * Texterna kommer utifrån, på kundens språk. Regeln räknar, den formulerar
   * inte: en tysk kund ska inte läsa svenska fel om sin egen anläggning.
   * Utan översättare svarar regelverket på svenska, som förut.
   */
  t: Translate = (key, vars) => translate("sv", key, vars),
): Diagnostic[] {
  const out: Diagnostic[] = [];
  const line = layout.placements
    .filter((p) => !p.aux)
    .sort((a, b) => a.pos - b.pos);
  const aux = layout.placements.filter((p) => p.aux);
  const all = layout.placements;
  const hall = hallBox(config);
  /*
   * Vilka maskiner som för paket mellan sig, läst ur portarna. Två maskiner
   * som hänger ihop står där de ska stå, hur de än är vridna — en överföring i
   * ett hörn är inget intrång i maskinzonen.
   */
  const { connections, mismatches } = findConnections(all);
  const linked = (a: Placement, b: Placement) =>
    isLinked(connections, a.instanceId, b.instanceId);
  /*
   * Pulpeten och ströfacksmagasinet ska stå intill maskinerna — det är där
   * operatören och trucken behöver dem. Att de står i en maskins zon är
   * meningen, inte ett intrång. En verklig krock (R-103) anmärks ändå.
   */
  const besideByDesign = (a: Placement, b: Placement) => a.aux || b.aux;

  /*
   * En inbyggnadsmaskin i en transportör är inte en krock.
   *
   * En höj- och sänkbar kedjekanal sitter mellan rullarna i rullbanan, en
   * paketläggare grenslar den. Mätt på fotavtryck går lådorna i varandra,
   * och det är rätt: det är så de monteras. Undantaget gäller bara mot en
   * vanlig transportör — två inbyggnadsmaskiner i varandra är fortfarande
   * ett fel, och det är därför det inte räcker att titta på den ena.
   */
  const nestsInside = (a: Placement, b: Placement) =>
    a.machine.mountsInside === true &&
    b.machine.category === "transport" &&
    b.machine.mountsInside !== true;

  /* ── R-103 Maskiner överlappar ──────────────────────────────────────── */
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      if (nestsInside(a, b) || nestsInside(b, a)) continue;
      const tolerance = linked(a, b) ? LINKED_TOUCH_MM : TOUCH_TOLERANCE_MM;
      if (!boxesOverlap(a.bbox, b.bbox, tolerance)) continue;
      const area = overlapAreaMm2(a.bbox, b.bbox) / 1e6;
      out.push({
        code: "R-103",
        severity: "error",
        title: t("rule.overlap.t"),
        detail: t("rule.overlap.d", {
          a: a.machine.name,
          b: b.machine.name,
          area: area.toFixed(1).replace(".", ","),
        }),
        instanceIds: [a.instanceId, b.instanceId],
        anchor: boxCenter(a.bbox),
      });
    }
  }

  /* ── R-104 Servicezon blockerad ─────────────────────────────────────── */
  for (const p of all) {
    for (const zone of p.zones.filter((z) => z.type === "service")) {
      const box = sidesOnly(zone.box, p);
      for (const other of all) {
        if (
          other.instanceId === p.instanceId ||
          linked(p, other) ||
          besideByDesign(p, other) ||
          // Transportören som maskinen är inbyggd i står med nödvändighet i
          // dess servicezon. Att påpeka det är att påpeka monteringen.
          nestsInside(p, other) ||
          nestsInside(other, p)
        )
          continue;
        if (!boxesOverlap(box, other.bbox, TOUCH_TOLERANCE_MM)) continue;
        out.push({
          code: "R-104",
          // Servicezonen är en upplysning: underhållet blir svårare, men inget
          // hindrar bygget. Den som vill se den hittar den i listan.
          severity: "info",
          title: t("rule.service.t"),
          detail: t("rule.service.d", {
            other: other.machine.name,
            machine: p.machine.name,
          }),
          instanceIds: [p.instanceId, other.instanceId],
          anchor: boxCenter(box),
        });
      }
    }
  }

  /* ── R-106 Maskinzonen inkräktad ────────────────────────────────────── */
  for (const p of all) {
    const clearance = p.zones.find((z) => z.type === "clearance");
    if (!clearance) continue;
    const sides = sidesOnly(clearance.box, p);

    for (const other of all) {
      if (
        other.instanceId === p.instanceId ||
        linked(p, other) ||
        besideByDesign(p, other) ||
        // Sitter den ena inbyggd i den andra ligger de med nödvändighet i
        // varandras maskinzoner. R-103 godtar monteringen; då kan inte den
        // här regeln anmärka på samma sak från andra hållet.
        nestsInside(p, other) ||
        nestsInside(other, p)
      )
        continue;
      if (!boxesOverlap(sides, other.bbox, TOUCH_TOLERANCE_MM)) continue;
      out.push({
        code: "R-106",
        severity: "warning",
        title: t("rule.clearance.t"),
        detail: t("rule.clearance.d", {
          other: other.machine.name,
          machine: p.machine.name,
        }),
        instanceIds: [p.instanceId, other.instanceId],
        anchor: boxCenter(other.bbox),
      });
    }

    for (const obj of config.drawn) {
      // Bara det som verkligen är i vägen. En truckzon hanteras av R-203,
      // en port är en öppning, och en ren markering — ett fundament, en
      // egen zon kunden ritat för sin egen skull — är inget hinder alls.
      if (!blocksMachines(obj)) continue;
      const box: Box = { x: obj.x, y: obj.y, l: obj.l, w: obj.w };
      if (!boxesOverlap(sides, box, TOUCH_TOLERANCE_MM)) continue;
      out.push({
        code: "R-106",
        severity: "warning",
        title: t("rule.clearance.t"),
        detail: t("rule.clearanceObj.d", {
          obj: obj.name,
          machine: p.machine.name,
        }),
        instanceIds: [p.instanceId],
        anchor: boxCenter(box),
      });
    }
  }

  /* ── R-602 Maskinen står åt fel håll ────────────────────────────────── */
  /*
   * Det vanligaste misstaget med fri placering: en maskin vriden ett halvt
   * varv, så att två utgångar — eller två ingångar — möts. Paketen kommer
   * inte vidare, och ritningen ser ändå ut som en linje.
   */
  const byId = new Map(all.map((p) => [p.instanceId, p]));
  for (const mm of mismatches) {
    const a = byId.get(mm.a)!;
    const b = byId.get(mm.b)!;
    out.push({
      code: "R-602",
      severity: "warning",
      title: t("rule.reversed.t"),
      detail: t(
        mm.role === "out" ? "rule.reversedOut.d" : "rule.reversedIn.d",
        {
          a: a.machine.name,
          b: b.machine.name,
        },
      ),
      instanceIds: [a.instanceId, b.instanceId],
      anchor: mm.at,
    });
  }

  /* ── R-105 Skyddszon skär truckgatan ────────────────────────────────── */
  for (const aisle of layout.aisles) {
    for (const p of all) {
      for (const zone of p.zones.filter((z) => z.type === "safety")) {
        if (!boxesOverlap(zone.box, aisle.box, TOUCH_TOLERANCE_MM)) continue;
        out.push({
          code: "R-105",
          severity: "error",
          title: t("rule.safety.t"),
          detail: t("rule.safety.d", {
            machine: p.machine.name,
            aisle: aisle.label.toLowerCase(),
          }),
          instanceIds: [p.instanceId],
          anchor: boxCenter(zone.box),
        });
      }
    }
  }

  /* ── R-201 Truckgatan får inte plats ────────────────────────────────── */
  for (const aisle of layout.aisles) {
    if (!boxContains(hall, aisle.box, 1)) {
      out.push({
        code: "R-201",
        severity: "error",
        title: t("rule.aisleOut.t"),
        detail: t("rule.aisleOut.d", {
          aisle: aisle.label,
          l: m(config.hall.lengthMm),
          w: m(config.hall.widthMm),
        }),
        instanceIds: [],
        anchor: boxCenter(aisle.box),
      });
    }
    if (aisle.widthMm < MIN_TRUCK_WIDTH_MM) {
      out.push({
        code: "R-201",
        severity: "warning",
        title: t("rule.aisleNarrow.t"),
        detail: t("rule.aisleNarrow.d", {
          aisle: aisle.label,
          w: m(aisle.widthMm),
          min: m(MIN_TRUCK_WIDTH_MM),
        }),
        instanceIds: [],
        anchor: boxCenter(aisle.box),
      });
    }
  }

  /* ── R-205 Ingen truckgata ritad ────────────────────────────────────── */
  if (layout.aisles.length === 0 && line.length > 0) {
    out.push({
      code: "R-205",
      severity: "warning",
      title: t("rule.noAisle.t"),
      detail: t("rule.noAisle.d"),
      instanceIds: [],
      anchor: boxCenter(layout.lineBounds),
    });
  }

  /* ── R-203 Hjälpobjekt står i truckgatan ────────────────────────────── */
  for (const aisle of layout.aisles) {
    for (const p of aux) {
      if (!boxesOverlap(p.bbox, aisle.box, TOUCH_TOLERANCE_MM)) continue;
      out.push({
        code: "R-203",
        severity: "error",
        title: t("rule.auxAisle.t", { machine: p.machine.name }),
        detail: t("rule.auxAisle.d", {
          machine: p.machine.name,
          aisle: aisle.label.toLowerCase(),
        }),
        instanceIds: [p.instanceId],
        anchor: boxCenter(p.bbox),
      });
    }
  }

  /* ── R-204 Magasinet nås inte utan att passera maskinerna ───────────── */
  const magazine = aux.find((p) => p.machine.category === "stickers" && p.aux);
  if (magazine && layout.aisles.length > 0 && line.length > 0) {
    // Närmaste truckzon är den trucken realistiskt kör från.
    const magazineCenter = boxCenter(magazine.bbox);
    const nearest = layout.aisles.reduce((best, a) => {
      const c = boxCenter(a.box);
      const d = Math.hypot(c.x - magazineCenter.x, c.y - magazineCenter.y);
      const bc = boxCenter(best.box);
      return d < Math.hypot(bc.x - magazineCenter.x, bc.y - magazineCenter.y)
        ? a
        : best;
    });
    const from = boxCenter(nearest.box);
    const to = boxCenter(magazine.bbox);
    const blocking = line.filter((p) => segmentIntersectsBox(from, to, p.bbox));
    if (blocking.length > 0) {
      out.push({
        code: "R-204",
        severity: "warning",
        title: t("rule.magazine.t"),
        detail: t("rule.magazine.d", {
          blocking: blocking.map((b) => b.machine.name).join(", "),
          magazine: magazine.machine.name,
        }),
        instanceIds: [
          magazine.instanceId,
          ...blocking.map((b) => b.instanceId),
        ],
        anchor: boxCenter(magazine.bbox),
      });
    }
  }

  /* ── R-207 Truckgatan når ingen port ────────────────────────────────── */
  const doors = config.drawn.filter((d) => d.kind === "door");
  if (doors.length > 0 && layout.aisles.length > 0) {
    for (const aisle of layout.aisles) {
      const reaches = doors.some((door) =>
        boxesOverlap(
          aisle.box,
          { x: door.x, y: door.y, l: door.l, w: door.w },
          -DOOR_REACH_MM,
        ),
      );
      if (reaches) continue;
      out.push({
        code: "R-207",
        severity: "warning",
        title: t("rule.aisleDoor.t"),
        detail: t("rule.aisleDoor.d", { aisle: aisle.label }),
        instanceIds: [],
        anchor: boxCenter(aisle.box),
      });
    }
  }

  /* ── R-301 Kapacitet under målet ────────────────────────────────────── */
  /*
   * Jämförs först när kunden angett sin kapacitet (lib/product). Innan dess
   * står målet på förvalet, och en varning om det var en anmärkning på en
   * siffra kunden inte skrivit in. Då blir det en enda notis i stället.
   *
   * Varningen säger också hur det kan lösas: en maskin vars takt går att
   * ställa upp får en knapp som gör det, annars sägs hur många maskiner
   * som behövs bredvid varandra.
   */
  const target = config.product.targetPackagesPerHour;
  const short = line.filter((p) => p.capacity > 0 && p.capacity < target);
  if (short.length > 0 && !productGiven(config.product)) {
    out.push({
      code: "R-301",
      severity: "info",
      title: t("rule.capacityPending.t"),
      detail: t("rule.capacityPending.d", { target }),
      instanceIds: [],
    });
  } else {
    for (const p of short) {
      const param = (p.machine.parameters ?? []).find(
        (q) =>
          q.affects === "capacity" &&
          q.type === "number" &&
          (q.max ?? 0) >= target,
      );
      const parallel = Math.ceil(target / p.capacity);
      out.push({
        code: "R-301",
        severity: "warning",
        title: t("rule.capacity.t"),
        detail:
          t("rule.capacity.d", { machine: p.machine.name, has: p.capacity, target }) +
          " " +
          (param
            ? t("rule.capacity.fixParam", { param: param.label, target })
            : t("rule.capacity.fixParallel", {
                count: parallel,
                machine: p.machine.name,
              })),
        instanceIds: [p.instanceId],
        anchor: boxCenter(p.bbox),
        fix: param
          ? {
              kind: "setParameter",
              instanceId: p.instanceId,
              parameterId: param.id,
              value: target,
              label: t("rule.capacity.fixParamButton", { target }),
            }
          : undefined,
      });
    }
  }

  /* ── R-305 Maskinen är kortare än paketet ───────────────────────────── */
  /*
   * Bara för maskiner där admin sagt att längden följer paketet, se
   * lib/packageLength. En rullbana som är kortare än paketet bär det inte.
   */
  for (const p of line) {
    const need = requiredLengthMm(p.machine, config.product);
    if (need === null || p.size.lengthMm >= need) continue;
    out.push({
      code: "R-305",
      severity: "warning",
      title: t("rule.tooShort.t"),
      detail: t("rule.tooShort.d", {
        machine: p.machine.name,
        has: m(p.size.lengthMm),
        need: m(need),
        pkg: m(config.product.packageLengthMm),
      }),
      instanceIds: [p.instanceId],
      anchor: boxCenter(p.bbox),
    });
  }

  /* ── R-302 / R-303 Produkten utanför maskinens intervall ────────────── */
  const prod = config.product;
  for (const p of line) {
    const c = p.machine.capacity;
    if (c.maxWeightKg <= 0) continue;
    const checks: [string, number, [number, number]][] = [
      ["product.length", prod.packageLengthMm, c.packageLengthMm],
      ["sidebar.widthMin", prod.packageWidthMinMm, c.packageWidthMm],
      ["sidebar.widthMax", prod.packageWidthMaxMm, c.packageWidthMm],
      ["product.height", prod.packageHeightMm, c.packageHeightMm],
    ];
    for (const [label, value, [min, max]] of checks) {
      if (value >= min && value <= max) continue;
      out.push({
        code: "R-302",
        severity: "error",
        title: t("rule.package.t"),
        detail: t("rule.package.d", {
          label: t(label).toLowerCase(),
          value: m(value),
          machine: p.machine.name,
          min: m(min),
          max: m(max),
        }),
        instanceIds: [p.instanceId],
        anchor: boxCenter(p.bbox),
      });
    }

    // Portarna måste rymma hela virkesbreddsintervallet, inte bara ett värde.
    for (const port of p.ports) {
      const [portMin, portMax] = p.machine.ports.find((x) => x.id === port.id)
        ?.widthMm ?? [0, 0];
      if (portMax <= 0) continue;
      if (
        prod.packageWidthMinMm >= portMin &&
        prod.packageWidthMaxMm <= portMax
      )
        continue;
      out.push({
        code: "R-304",
        severity: "warning",
        title: t("rule.portWidth.t"),
        detail: t("rule.portWidth.d", {
          port: port.id,
          machine: p.machine.name,
          portMin: m(portMin),
          portMax: m(portMax),
          prodMin: m(prod.packageWidthMinMm),
          prodMax: m(prod.packageWidthMaxMm),
        }),
        instanceIds: [p.instanceId],
        anchor: port.pos,
      });
    }
    if (prod.packageWeightKg > c.maxWeightKg) {
      out.push({
        code: "R-303",
        severity: "error",
        title: t("rule.weight.t"),
        detail: t("rule.weight.d", {
          kg: prod.packageWeightKg,
          machine: p.machine.name,
          max: c.maxWeightKg,
        }),
        instanceIds: [p.instanceId],
        anchor: boxCenter(p.bbox),
      });
    }
  }

  /* ── R-401 / R-402 Hallens gränser ──────────────────────────────────── */
  /*
   * En maskin får sticka ut ur hallen.
   *
   * Det var ett fel förut, och det var fel: en rullbana som går vidare ut
   * genom en port är vardag på ett sågverk, och med ett fel på den gick
   * steget "Anläggningen" aldrig att bocka av. Nu är det en anmärkning,
   * och går maskinen ut genom en ritad port sägs ingenting alls — då är
   * det inte en olycka utan en öppning man valt.
   */
  const openings = config.drawn.filter((d) => d.kind === "door");
  for (const p of all) {
    if (boxContains(hall, p.bbox, 1)) continue;
    const throughDoor = openings.some((d) =>
      boxesOverlap(p.bbox, { x: d.x, y: d.y, l: d.l, w: d.w }, -DOOR_REACH_MM),
    );
    if (throughDoor) continue;
    out.push({
      code: "R-401",
      severity: "warning",
      title: t("rule.outsideHall.t"),
      detail: t("rule.outsideHall.d", {
        machine: p.machine.name,
        l: m(config.hall.lengthMm),
        w: m(config.hall.widthMm),
      }),
      instanceIds: [p.instanceId],
      anchor: boxCenter(p.bbox),
    });
  }
  for (const p of all) {
    if (p.size.heightMm <= config.hall.clearHeightMm) continue;
    out.push({
      code: "R-402",
      severity: "error",
      title: t("rule.tooTall.t"),
      detail: t("rule.tooTall.d", {
        machine: p.machine.name,
        h: m(p.size.heightMm),
        clear: m(config.hall.clearHeightMm),
      }),
      instanceIds: [p.instanceId],
      anchor: boxCenter(p.bbox),
    });
  }

  /* ── R-403 Kollision med ritad vägg eller no-go-zon ─────────────────── */
  for (const p of all) {
    for (const obj of config.drawn) {
      // Portar är öppningar och truckzoner hanteras av R-203; varken eller
      // är ett hinder som maskinen kan "krocka" med.
      // Zonsorten avgör: en spärrad yta spärrar, ett fundament gör det inte.
      if (!blocksMachines(obj)) continue;
      const box: Box = { x: obj.x, y: obj.y, l: obj.l, w: obj.w };
      if (!boxesOverlap(p.bbox, box, TOUCH_TOLERANCE_MM)) continue;
      // En vinklad vägg fyller bara triangeln i sitt hörn.
      if (
        obj.cut &&
        !boxHitsPolygon(p.bbox, cutTriangle(box, obj.cut), TOUCH_TOLERANCE_MM)
      )
        continue;
      /*
       * R-405: ett övrigt objekt — en pelare, ett pallställ, en maskin som
       * redan står i hallen. Egen kod, för det är något annat att rätta än
       * en vägg: kunden flyttar sin maskin, inte pelaren.
       */
      if (obj.kind === "object") {
        out.push({
          code: "R-405",
          severity: "error",
          title: t("rule.hitObject.t"),
          detail: t("rule.hitObj.d", {
            machine: p.machine.name,
            obj: obj.name,
          }),
          instanceIds: [p.instanceId],
          anchor: boxCenter(p.bbox),
        });
        continue;
      }
      out.push({
        code: "R-403",
        severity: "error",
        title: obj.kind === "wall" ? t("rule.hitWall.t") : t("rule.hitNogo.t"),
        detail: t("rule.hitObj.d", { machine: p.machine.name, obj: obj.name }),
        instanceIds: [p.instanceId],
        anchor: boxCenter(p.bbox),
      });
    }
  }

  /* ── R-404 Maskin i truckgatan ──────────────────────────────────────── */
  for (const aisle of layout.aisles) {
    for (const p of line) {
      if (!boxesOverlap(p.bbox, aisle.box, TOUCH_TOLERANCE_MM)) continue;
      out.push({
        code: "R-404",
        severity: "error",
        title: t("rule.inAisle.t"),
        detail: t("rule.inAisle.d", {
          machine: p.machine.name,
          aisle: aisle.label.toLowerCase(),
        }),
        instanceIds: [p.instanceId],
        anchor: boxCenter(p.bbox),
      });
    }
  }

  /* ── R-501 Beroenden och konflikter ─────────────────────────────────── */
  const presentIds = new Set(layout.placements.map((p) => p.machineId));
  for (const p of layout.placements) {
    for (const req of p.machine.requires ?? []) {
      if (presentIds.has(req)) continue;
      const reqMachine = getMachine(req, library);
      out.push({
        code: "R-501",
        severity: "error",
        title: t("rule.requires.t"),
        detail: t("rule.requires.d", {
          machine: p.machine.name,
          needs: reqMachine?.name ?? req,
        }),
        instanceIds: [p.instanceId],
        anchor: boxCenter(p.bbox),
        fix: {
          kind: "addMachine",
          machineId: req,
          label: t("rule.addFix", { machine: reqMachine?.name ?? req }),
        },
      });
    }
    for (const conflict of p.machine.conflictsWith ?? []) {
      if (!presentIds.has(conflict)) continue;
      out.push({
        code: "R-501",
        severity: "error",
        title: t("rule.conflict.t"),
        detail: t("rule.conflict.d", {
          machine: p.machine.name,
          other: getMachine(conflict, library)?.name ?? conflict,
        }),
        instanceIds: [p.instanceId],
        anchor: boxCenter(p.bbox),
      });
    }
  }

  /* ── R-107 Maskinen finns inte i biblioteket ────────────────────────── */
  for (const u of layout.unplaced) {
    out.push({
      code: "R-107",
      severity: "error",
      title: t("rule.unknown.t"),
      detail: t("rule.unknown.d", {
        machine: getMachine(u.machineId, library)?.name ?? u.machineId,
        reason: t("rule.reasonMissing"),
      }),
      instanceIds: [u.instanceId],
    });
  }

  return worstPerPair(dedupe(out));
}

/** Regler som handlar om två maskiner och hur nära de står, värst först. */
const PAIR_RANK = ["R-103", "R-106", "R-104"];

/**
 * En anmärkning per maskinpar.
 *
 * Två maskiner som står i varandra är i varandras maskinzon och servicezon
 * också. Att säga det tre gånger — och en gång till för den andra maskinens
 * zoner — är brus som döljer det som faktiskt behöver göras: flytta isär dem.
 * Bara den allvarligaste anmärkningen per par står kvar.
 */
function worstPerPair(list: Diagnostic[]): Diagnostic[] {
  const best = new Map<string, number>();
  const pairKey = (d: Diagnostic) => [...d.instanceIds].sort().join("|");
  for (const d of list) {
    const rank = PAIR_RANK.indexOf(d.code);
    if (rank < 0 || d.instanceIds.length !== 2) continue;
    const key = pairKey(d);
    best.set(key, Math.min(best.get(key) ?? rank, rank));
  }
  const kept = new Set<string>();
  return list.filter((d) => {
    const rank = PAIR_RANK.indexOf(d.code);
    if (rank < 0 || d.instanceIds.length !== 2) return true;
    const key = pairKey(d);
    if (rank !== best.get(key) || kept.has(key)) return false;
    kept.add(key);
    return true;
  });
}

/** Samma regel på samma maskinpar rapporteras en gång. */
function dedupe(list: Diagnostic[]): Diagnostic[] {
  const seen = new Set<string>();
  const order = { error: 0, warning: 1, info: 2 } as const;
  return list
    .filter((d) => {
      const key = `${d.code}|${[...d.instanceIds].sort().join(",")}|${d.title}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort(
      (a, b) =>
        order[a.severity] - order[b.severity] || a.code.localeCompare(b.code),
    );
}

export function boundsOfAll(placements: Placement[]): Box {
  return unionBox(placements.map((p) => p.bbox));
}
