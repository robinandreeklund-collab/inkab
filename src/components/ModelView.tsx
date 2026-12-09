"use client";

import { useEffect, useRef, useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import {
  commitDraft,
  draftHeight,
  draftPreview,
  DRAFT_SNAP_MM,
} from "@/lib/draft";
import { zoneDef } from "@/lib/zones";
import type { ZoneId } from "@/lib/zones";
import { objectDef } from "@/lib/objects";
import { cutTriangle } from "@/lib/geometry";
import { meters } from "@/lib/format";
import { orientationEuler } from "@/lib/cad/orientation";
import { MACHINE_DRAG_TYPE } from "@/lib/dragTypes";
import { useLocale, useT } from "@/lib/i18n";
import { Tip, ViewBar } from "./ui";
import { HairlineFigure } from "./HairlineFigure";
import { toolHelp } from "./toolHelp";
import type {
  Box,
  DrawnKind,
  DrawnObject,
  LayoutResult,
  Configuration,
  Machine,
  Placement,
  Vec2,
} from "@/lib/types";

/** Maskinernas färg i 3D: INKAB:s stålblå, mörk nog att synas mot golvet. */
const MACHINE_TINT = "#3d566e";

/** Bredden på hallgränsens målade markering i modellen, meter. */
const HALL_MARK = 0.3;
/** Hur långt marken går utanför hallen, meter. */
const GROUND_PAD = 14;

/** Maskiner snappar till samma raster som det som ritas, mm. */
const SNAP_MM = DRAFT_SNAP_MM;
const snap = (v: number) => Math.round(v / SNAP_MM) * SNAP_MM;

/** Fördefinierade kameravinklar. */
export type CameraPreset = "overview" | "top" | "infeed" | "side" | "outfeed";

type ViewApi = {
  update: (c: Configuration, l: LayoutResult) => void;
  /** Markerar en maskin utan att bygga om scenen. */
  select: (id: string | null) => void;
  dispose: () => void;
  /** Punkten på golvet under en skärmkoordinat, i hallens mm. */
  floorAt: (clientX: number, clientY: number) => Vec2 | null;
  /** Visar fotavtrycket av en maskin som dras in ur katalogen. */
  ghost: (machine: Machine | null, at: Vec2 | null) => void;
  preset: (name: CameraPreset) => void;
  orbit: (azimuthDeg: number, polarDeg: number) => void;
  zoom: (factor: number) => void;
};

/**
 * 3D-vy med riktiga maskinmodeller.
 *
 * Ladas lat: three.js och GLTFLoader importeras först när vyn öppnas, så
 * huvudbundlen påverkas inte. Varje SKU laddas en gång och instansieras —
 * en anläggning har 10–40 maskiner men bara 10–15 unika modeller, och det är
 * antalet unika som kostar.
 *
 * Maskiner utan modell ritas som en låda i sitt fotavtryck, så vyn fungerar
 * medan biblioteket fylls på.
 */
export function ModelView() {
  const config = useConfigStore((s) => s.config);
  const layout = useConfigStore((s) => s.layout);
  const selectedId = useConfigStore((s) => s.selectedId);
  const tool = useConfigStore((s) => s.tool);
  const library = useConfigStore((s) => s.library);
  const locale = useLocale();
  const t = useT();
  /*
   * Scenen byggs en gång, så en t() fångad vid första renderingen skulle
   * frysa måttens språk. Referensen pekar alltid på den aktuella, och
   * effekten längst ner bygger om lagret när kunden byter språk.
   */
  const tRef = useRef(t);
  tRef.current = t;

  const mount = useRef<HTMLDivElement | null>(null);
  const api = useRef<ViewApi | null>(null);
  /** Kamerans riktning runt hallen, grader — för kompassen i orbitkontrollen. */
  const [azimuth, setAzimuth] = useState(0);

  const [status, setStatus] = useState("Startar 3D-vyn…");
  const [loaded, setLoaded] = useState<{
    withModel: number;
    total: number;
  } | null>(null);
  /** Maskiner där modellens mått inte stämmer med bibliotekets. */
  const [mismatches, setMismatches] = useState<string[]>([]);
  /**
   * Modeller som är inlagda på maskinen men inte gick att hämta. Tidigare
   * ritades maskinen bara som en låda, vilket ser likadant ut som "ingen
   * modell" — och den vanligaste orsaken är att servern startat om utan
   * DATABASE_URL, alltså precis det man behöver få veta.
   */
  const [missing, setMissing] = useState<string[]>([]);

  useEffect(() => {
    let disposed = false;
    const element = mount.current;
    if (!element) return;

    (async () => {
      const [THREE, { GLTFLoader }, { OrbitControls }, { MeshoptDecoder }] =
        await Promise.all([
          import("three"),
          import("three/examples/jsm/loaders/GLTFLoader.js"),
          import("three/examples/jsm/controls/OrbitControls.js"),
          import("three/examples/jsm/libs/meshopt_decoder.module.js"),
        ]);
      if (disposed) return;

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      element.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#eceef0");

      const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 500);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.maxPolarAngle = Math.PI / 2.05;
      let lastAzimuth = 0;
      controls.addEventListener("change", () => {
        const deg = (controls.getAzimuthalAngle() * 180) / Math.PI;
        if (Math.abs(deg - lastAzimuth) < 1) return;
        lastAzimuth = deg;
        setAzimuth(deg);
      });

      // Enkel studioljussättning. Läsbarhet före fotorealism.
      scene.add(new THREE.HemisphereLight(0xffffff, 0x9099a5, 2.1));
      const sun = new THREE.DirectionalLight(0xffffff, 2.2);
      sun.position.set(24, 34, 16);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      const s = 60;
      Object.assign(sun.shadow.camera, {
        left: -s,
        right: s,
        top: s,
        bottom: -s,
        near: 1,
        far: 200,
      });
      scene.add(sun);

      /*
       * Modellerna kommer ur STEP-filerna i neutral grå och vit, och mot det
       * ljusa golvet blev hela anläggningen en blek massa. Varje material
       * färgas mot INKAB:s stålblå: vitt blir mörkt stålblått och mörka delar
       * ännu mörkare, så att modellens egna skillnader syns kvar. En lätt
       * metallisk yta gör att ljuset tar i kanterna.
       */
      const TINT = new THREE.Color(MACHINE_TINT);
      const tinted = (
        material: import("three").Material | import("three").Material[],
      ) => {
        const one = (m: import("three").Material) => {
          const copy = m.clone() as import("three").MeshStandardMaterial;
          if (copy.color) copy.color.multiply(TINT);
          if ("metalness" in copy)
            copy.metalness = Math.max(copy.metalness ?? 0, 0.35);
          if ("roughness" in copy)
            copy.roughness = Math.min(copy.roughness ?? 1, 0.6);
          return copy;
        };
        return Array.isArray(material) ? material.map(one) : one(material);
      };

      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const cache = new Map<string, Promise<import("three").Object3D>>();

      /** Laddar en SKU en gång; alla instanser klonar samma geometri. */
      const loadModel = (url: string) => {
        let existing = cache.get(url);
        if (!existing) {
          existing = loader.loadAsync(url).then((gltf) => {
            gltf.scene.traverse((node) => {
              const mesh = node as import("three").Mesh;
              if (!mesh.isMesh) return;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              mesh.material = tinted(mesh.material);
            });
            return gltf.scene;
          });
          cache.set(url, existing);
        }
        return existing;
      };

      const world = new THREE.Group();
      scene.add(world);

      /*
       * Markering, drag och släpp.
       *
       * Varje maskin är en grupp märkt med sitt instans-id. Ett klick träffar
       * en mesh någonstans i modellen; vi går uppåt tills vi hittar gruppen.
       * Under ett drag flyttas bara gruppen i scenen — konfigurationen ändras
       * när man släpper, så att ett drag blir ett steg att ångra och modellerna
       * inte laddas om för varje millimeter.
       */
      const groups = new Map<string, import("three").Group>();
      const origins = new Map<string, Vec2>();
      /** Väggarna, portarna och zonerna i scenen, så att de går att peka på. */
      const drawnMeshes = new Map<string, import("three").Mesh>();
      const raycaster = new THREE.Raycaster();
      const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      let selection: import("three").BoxHelper | null = null;
      let ghostMesh: import("three").Mesh | null = null;
      let draftMesh: import("three").Object3D | null = null;

      const ndc = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        return new THREE.Vector2(
          ((clientX - rect.left) / rect.width) * 2 - 1,
          -((clientY - rect.top) / rect.height) * 2 + 1,
        );
      };
      const floorAt = (clientX: number, clientY: number): Vec2 | null => {
        raycaster.setFromCamera(ndc(clientX, clientY), camera);
        const hit = raycaster.ray.intersectPlane(
          floorPlane,
          new THREE.Vector3(),
        );
        return hit ? { x: hit.x * 1000, y: hit.z * 1000 } : null;
      };
      /**
       * Punkten man siktar på när man ritar.
       *
       * Inte samma sak som punkten på golvplanet. Siktar man på en vägg
       * eller en maskin ska det räknas där den står — inte där strålen
       * fortsätter förbi den och träffar golvet flera meter bakom. Det är
       * skillnaden mellan att sätta porten i väggen man tittar på och att
       * sätta den en bit utanför hallen.
       *
       * Träffar strålen ingenting används golvplanet, men aldrig längre bort
       * än marken går: nära horisonten korsar strålen golvet hundratals
       * meter bort, och en vägg dragen dit blir en kilometerlång låda man
       * sedan får leta efter.
       */
      const drawPoint = (clientX: number, clientY: number): Vec2 | null => {
        raycaster.setFromCamera(ndc(clientX, clientY), camera);
        const hit = raycaster.intersectObjects(
          [...drawnMeshes.values(), ...groups.values()],
          true,
        )[0];
        const point =
          hit?.point ??
          raycaster.ray.intersectPlane(floorPlane, new THREE.Vector3());
        if (!point) return null;
        const pad = GROUND_PAD * 1000;
        return {
          x: Math.min(Math.max(point.x * 1000, -pad), hallSize.l * 1000 + pad),
          y: Math.min(Math.max(point.z * 1000, -pad), hallSize.w * 1000 + pad),
        };
      };
      const machineAt = (clientX: number, clientY: number): string | null => {
        raycaster.setFromCamera(ndc(clientX, clientY), camera);
        const hits = raycaster.intersectObjects([...groups.values()], true);
        for (const hit of hits) {
          let node: import("three").Object3D | null = hit.object;
          while (node && !node.userData.instanceId) node = node.parent;
          if (node) return node.userData.instanceId as string;
        }
        return null;
      };
      /** Den ritade väggen, porten eller zonen under pekaren. */
      const drawnAt = (clientX: number, clientY: number): string | null => {
        raycaster.setFromCamera(ndc(clientX, clientY), camera);
        const hits = raycaster.intersectObjects(
          [...drawnMeshes.values()],
          false,
        );
        const id = hits[0]?.object.userData.drawnId;
        return typeof id === "string" ? id : null;
      };
      const highlight = (id: string | null) => {
        if (selection) {
          scene.remove(selection);
          selection.dispose();
          selection = null;
        }
        // Markeringen sitter lika gärna på en vägg som på en maskin.
        const target = id ? (groups.get(id) ?? drawnMeshes.get(id)) : undefined;
        if (!target) return;
        selection = new THREE.BoxHelper(target, 0x5980a6);
        scene.add(selection);
      };
      const showDraft = (
        draft: { kind: DrawnKind; zone?: ZoneId; box: Box } | null,
      ) => {
        if (draftMesh) {
          scene.remove(draftMesh);
          disposeTree(draftMesh);
          draftMesh = null;
        }
        if (!draft) return;
        draftMesh = draftGhost(THREE, draft.kind, draft.zone, draft.box);
        scene.add(draftMesh);
      };

      /**
       * Ritar en vägg, en port eller en zon på golvet i modellen.
       *
       * Geometrin kommer ur lib/draft, samma funktioner som planvyn anropar:
       * samma raster, samma rätning till axel, samma stängda hörn och samma
       * namn i ordningen. Vyn står bara för pekaren och för det man ser
       * medan man drar.
       */
      const startDraw = (kind: DrawnKind, event: PointerEvent) => {
        const start = drawPoint(event.clientX, event.clientY);
        if (!start) return;
        // Av innan kamerakontrollen hinner ta pekaren — vi ligger i
        // capture-fasen på föräldern just för det här.
        controls.enabled = false;
        const walls = () =>
          useConfigStore
            .getState()
            .config.drawn.filter((d) => d.kind === "wall");
        // Ett klick med objektverktyget ställer ut objektet i sin storlek.
        let latest: Box | null =
          kind === "object" ? { x: start.x, y: start.y, l: 0, w: 0 } : null;

        const move = (e: PointerEvent) => {
          const now = drawPoint(e.clientX, e.clientY);
          if (!now) return;
          const store = useConfigStore.getState();
          latest = draftPreview(kind, start, now, walls(), store.config.hall);
          // Zonsorten följer med in i förhandsvisningen: väljer man lageryta
          // ska det vara en lageryta man drar upp, inte en grå ruta som
          // byter färg först när man släpper.
          showDraft({
            kind,
            zone: kind === "zone" ? store.zoneKind : undefined,
            box: latest,
          });
        };
        const up = () => {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
          window.removeEventListener("pointercancel", up);
          controls.enabled = true;
          showDraft(null);
          if (!latest) return;
          const store = useConfigStore.getState();
          const object = commitDraft(kind, latest, {
            drawn: store.config.drawn,
            walls: walls(),
            hall: store.config.hall,
            zone: store.zoneKind,
            object: store.objectKind,
            t: tRef.current,
          });
          if (!object) return;
          store.addDrawn(object);
          store.select(object.id);
          // Som i planen: zoner och objekt ställs ofta ut i rader.
          if (kind !== "zone" && kind !== "object") store.setTool("select");
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
      };

      /** Flyttar en ritad vägg, port eller zon genom att dra i den. */
      const startDrawnDrag = (
        object: DrawnObject,
        event: PointerEvent,
        mesh: import("three").Mesh,
      ) => {
        const start = drawPoint(event.clientX, event.clientY);
        if (!start) return;
        controls.enabled = false;
        const from = mesh.position.clone();
        let target = { x: object.x, y: object.y };

        const move = (e: PointerEvent) => {
          const now = drawPoint(e.clientX, e.clientY);
          if (!now) return;
          // Läget snappas, inte förflyttningen — samma raster som i planvyn.
          target = {
            x: snap(object.x + now.x - start.x),
            y: snap(object.y + now.y - start.y),
          };
          mesh.position.set(
            from.x + (target.x - object.x) / 1000,
            from.y,
            from.z + (target.y - object.y) / 1000,
          );
          selection?.update();
        };
        const up = () => {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
          window.removeEventListener("pointercancel", up);
          controls.enabled = true;
          if (target.x !== object.x || target.y !== object.y) {
            useConfigStore.getState().updateDrawn(object.id, target);
          }
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
      };

      const onPointerDown = (event: PointerEvent) => {
        if (event.button !== 0 || event.target !== renderer.domElement) return;
        const store = useConfigStore.getState();

        // Ett ritverktyg är valt: dra upp objektet direkt på golvet.
        if (store.tool !== "select" && store.tool !== "measure") {
          startDraw(store.tool, event);
          return;
        }

        const id = machineAt(event.clientX, event.clientY);
        const startScreen = { x: event.clientX, y: event.clientY };

        if (!id) {
          // Ingen maskin: kanske en vägg, en port eller en zon.
          const drawnId = drawnAt(event.clientX, event.clientY);
          const object = drawnId
            ? store.config.drawn.find((d) => d.id === drawnId)
            : undefined;
          const mesh = drawnId ? drawnMeshes.get(drawnId) : undefined;
          if (object && mesh) {
            // Skift eller Ctrl: lägg till i markeringen, inget drag.
            if (event.shiftKey || event.ctrlKey || event.metaKey) {
              store.select(object.id, { toggle: true });
              return;
            }
            store.select(object.id);
            startDrawnDrag(object, event, mesh);
            return;
          }
          // Tomt golv: ett klick utan rörelse avmarkerar, ett drag vrider kameran.
          const up = (e: PointerEvent) => {
            window.removeEventListener("pointerup", up);
            if (
              Math.hypot(e.clientX - startScreen.x, e.clientY - startScreen.y) <
              4
            )
              store.select(null);
          };
          window.addEventListener("pointerup", up);
          return;
        }

        /*
         * Gruppen hämtas före markeringen, och markeringen bygger inte om
         * scenen (se select nedan). Förut byggde en ny markering om hela
         * världen, och draget flyttade en grupp som inte längre fanns i den:
         * maskinen stod still under draget och hoppade först vid släppet.
         */
        const group = groups.get(id);
        const origin = origins.get(id);
        if (event.shiftKey || event.ctrlKey || event.metaKey) {
          store.select(id, { toggle: true });
          return;
        }
        store.select(id);
        const start = floorAt(event.clientX, event.clientY);
        if (!group || !origin || !start) return;
        controls.enabled = false;
        const from = group.position.clone();
        let target = origin;

        const move = (e: PointerEvent) => {
          const now = floorAt(e.clientX, e.clientY);
          if (!now) return;
          // Positionen snappas, inte förflyttningen — samma raster som i planvyn.
          target = {
            x: snap(origin.x + now.x - start.x),
            y: snap(origin.y + now.y - start.y),
          };
          group.position.set(
            from.x + (target.x - origin.x) / 1000,
            from.y,
            from.z + (target.y - origin.y) / 1000,
          );
          selection?.update();
        };
        const up = () => {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
          controls.enabled = true;
          if (target.x !== origin.x || target.y !== origin.y) {
            useConfigStore.getState().moveMachine(id, target);
          }
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
      };
      // På föräldern i capture-fasen: då hinner vi stänga av orbitkontrollen
      // innan den tar pekaren, när man tar tag i en maskin.
      element.addEventListener("pointerdown", onPointerDown, { capture: true });

      const ghost = (machine: Machine | null, at: Vec2 | null) => {
        if (ghostMesh) {
          scene.remove(ghostMesh);
          ghostMesh.geometry.dispose();
          ghostMesh = null;
        }
        if (!machine || !at) return;
        const l = machine.footprint.lengthMm / 1000;
        const w = machine.footprint.widthMm / 1000;
        const h = Math.max(machine.footprint.heightMm, 200) / 1000;
        ghostMesh = new THREE.Mesh(
          new THREE.BoxGeometry(l, h, w),
          new THREE.MeshStandardMaterial({
            color: "#2f5f8a",
            transparent: true,
            opacity: 0.35,
          }),
        );
        ghostMesh.position.set(at.x / 1000, h / 2, at.y / 1000);
        scene.add(ghostMesh);
      };

      /*
       * Kamerarörelser. Förinställda vyer och orbitknapparna glider dit i
       * stället för att hoppa, så att man ser var man hamnade i förhållande
       * till var man var.
       */
      let hallSize = { l: 40, w: 20 };
      let flight: {
        from: import("three").Vector3;
        to: import("three").Vector3;
        targetFrom: import("three").Vector3;
        targetTo: import("three").Vector3;
        start: number;
      } | null = null;
      const fly = (
        to: import("three").Vector3,
        target: import("three").Vector3,
      ) => {
        flight = {
          from: camera.position.clone(),
          to,
          targetFrom: controls.target.clone(),
          targetTo: target,
          start: performance.now(),
        };
      };
      const preset = (name: CameraPreset) => {
        const centre = new THREE.Vector3(hallSize.l / 2, 0, hallSize.w / 2);
        const span = Math.max(hallSize.l, hallSize.w);
        const at = {
          overview: new THREE.Vector3(
            centre.x - span * 0.55,
            span * 0.5,
            centre.z + span * 0.75,
          ),
          // Rakt uppifrån, med en hårsmån lutning så att orbitkontrollen vet var norr är.
          top: new THREE.Vector3(centre.x, span * 1.15, centre.z + 0.01),
          infeed: new THREE.Vector3(
            centre.x - span * 0.85,
            span * 0.22,
            centre.z,
          ),
          side: new THREE.Vector3(centre.x, span * 0.3, centre.z + span * 0.9),
          outfeed: new THREE.Vector3(
            centre.x + span * 0.85,
            span * 0.22,
            centre.z,
          ),
        }[name];
        fly(at, centre);
      };
      const orbit = (azimuthDeg: number, polarDeg: number) => {
        const offset = camera.position.clone().sub(controls.target);
        const spherical = new THREE.Spherical().setFromVector3(offset);
        spherical.theta += (azimuthDeg * Math.PI) / 180;
        spherical.phi = Math.min(
          controls.maxPolarAngle,
          Math.max(0.05, spherical.phi + (polarDeg * Math.PI) / 180),
        );
        fly(
          new THREE.Vector3().setFromSpherical(spherical).add(controls.target),
          controls.target.clone(),
        );
      };
      const zoom = (factor: number) => {
        const offset = camera.position
          .clone()
          .sub(controls.target)
          .multiplyScalar(factor);
        fly(offset.add(controls.target), controls.target.clone());
      };
      let framedFor = "";

      const clear = (group: import("three").Object3D) => {
        while (group.children.length) group.remove(group.children[0]);
      };

      let generation = 0;

      /** Den markerade maskinen. Ändras utan ombyggnad; update läser den. */
      let sel: string | null = null;
      const select = (id: string | null) => {
        sel = id;
        // highlight hittar själv rätt låda, maskin som ritat objekt.
        highlight(id);
      };

      const update = async (cfg: Configuration, result: LayoutResult) => {
        const mine = ++generation;
        clear(world);
        groups.clear();
        origins.clear();
        drawnMeshes.clear();

        const hallL = cfg.hall.lengthMm / 1000;
        const hallW = cfg.hall.widthMm / 1000;

        /*
         * Hallen är en byggnad, också här.
         *
         * Golvet låg förut som en ensam platta i nästan samma ton som
         * bakgrunden, och rutnätet var kvadratiskt och spillde utanför den
         * korta sidan — man såg inte var lokalen slutade. Nu finns mark
         * under, ett ljust golv på den, rutnätet klippt till hallen, och en
         * låg sockelmur runt om som ger byggnaden en kant i rummet. Muren
         * är låg med flit: den ska rama in, inte skymma maskinerna.
         */
        const ground = new THREE.Mesh(
          new THREE.PlaneGeometry(
            hallL + GROUND_PAD * 2,
            hallW + GROUND_PAD * 2,
          ),
          new THREE.MeshStandardMaterial({ color: "#dfe2e6", roughness: 1 }),
        );
        ground.rotation.x = -Math.PI / 2;
        ground.position.set(hallL / 2, -0.02, hallW / 2);
        ground.receiveShadow = true;
        world.add(ground);

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(hallL, hallW),
          new THREE.MeshStandardMaterial({ color: "#f4f5f7", roughness: 0.95 }),
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(hallL / 2, 0, hallW / 2);
        floor.receiveShadow = true;
        world.add(floor);

        // Metersrutnät, klippt till hallen i stället för en kvadrat över den.
        const metre: number[] = [];
        for (let x = 1; x < hallL; x += 1)
          metre.push(x, 0.003, 0, x, 0.003, hallW);
        for (let z = 1; z < hallW; z += 1)
          metre.push(0, 0.003, z, hallL, 0.003, z);
        const metreGeom = new THREE.BufferGeometry();
        metreGeom.setAttribute(
          "position",
          new THREE.Float32BufferAttribute(metre, 3),
        );
        world.add(
          new THREE.LineSegments(
            metreGeom,
            new THREE.LineBasicMaterial({
              color: 0xaeb6bf,
              transparent: true,
              opacity: 0.55,
            }),
          ),
        );

        /*
         * Hallens gräns, målad på golvet.
         *
         * Först blev det en sockelmur runt om — en byggnad, och det var för
         * mycket. Det som behövs är en tydlig markering som säger var
         * lokalen tar slut, så som en hallgräns målas på ett golv. Den
         * ligger platt, skymmer ingenting och syns från varje kameravinkel.
         */
        const markMat = new THREE.MeshBasicMaterial({ color: "#17202a" });
        const stripe = (l: number, w: number, cx: number, cz: number) => {
          const mark = new THREE.Mesh(
            new THREE.BoxGeometry(l, 0.02, w),
            markMat,
          );
          mark.position.set(cx, 0.012, cz);
          world.add(mark);
        };
        const MW = HALL_MARK;
        stripe(hallL + MW, MW, hallL / 2, 0);
        stripe(hallL + MW, MW, hallL / 2, hallW);
        stripe(MW, hallW, 0, hallW / 2);
        stripe(MW, hallW, hallL, hallW / 2);

        // Måttlagret: utan det är modellvyn en bild, inte en ritning.
        world.add(buildDimensions(THREE, cfg, result, tRef.current));

        // Ritade objekt: väggar, portar och kundens zoner.
        for (const object of cfg.drawn) {
          const mesh = drawnMesh(THREE, object);
          mesh.receiveShadow = true;
          if (object.kind === "wall") mesh.castShadow = true;
          // Id:t på lådan gör det ritade valbart också här: ett klick på
          // väggen man just drog markerar den, och då biter Delete, R och
          // sidopanelen på den precis som i planen.
          mesh.userData.drawnId = object.id;
          drawnMeshes.set(object.id, mesh);
          world.add(mesh);
          if (object.id === sel) highlight(sel);
        }

        const withModel = result.placements.filter(
          (p) => p.machine.model?.glb,
        ).length;
        const found: string[] = [];
        const absent: string[] = [];
        setLoaded({ withModel, total: result.placements.length });
        setMismatches([]);
        setMissing([]);
        setStatus(
          withModel === 0
            ? tRef.current("model.noModels")
            : tRef.current("model.withModels", {
                count: withModel,
                total: result.placements.length,
              }),
        );

        for (const placement of result.placements) {
          const url = placement.machine.model?.glb;
          const group = new THREE.Group();
          // Solverns origo är maskinens minhörn; modellens origo är
          // inmatningsporten i golvnivå, alltså samma punkt.
          group.position.set(
            placement.bbox.x / 1000,
            0,
            placement.bbox.y / 1000,
          );
          group.userData.instanceId = placement.instanceId;
          world.add(group);
          groups.set(placement.instanceId, group);
          origins.set(placement.instanceId, placement.origin);

          if (url) {
            try {
              const model = await loadModel(url);
              if (mine !== generation) return;

              // Två lager rotation, med flit. Det inre bär modellens egen
              // orientering — vilken axel som var upp i CAD:en och hur den
              // ska vridas för att peka med flödet. Det yttre bär solverns
              // placering. Hålls de isär kan de ställas in var för sig utan
              // att man behöver räkna ut hur de kombineras.
              const oriented = model.clone(true);
              const euler = orientationEuler(placement.machine.model);
              oriented.rotation.set(euler.x, euler.y, 0, euler.order);

              const clone = new THREE.Group();
              clone.add(
                placement.machine.parametricLength
                  ? tileSections(THREE, oriented, placement.size.lengthMm)
                  : oriented,
              );
              clone.rotation.y = -(placement.rotation * Math.PI) / 180;
              if (placement.mirrored !== !!placement.machine.model?.flipped) {
                clone.scale.z *= -1;
              }

              const fit = alignToFootprint(THREE, clone, placement);
              const off =
                fit &&
                (Math.abs(fit.modelLengthMm - placement.size.lengthMm) >
                  placement.size.lengthMm * 0.05 ||
                  Math.abs(fit.modelWidthMm - placement.size.widthMm) >
                    placement.size.widthMm * 0.05);
              if (fit && off) {
                found.push(
                  tRef.current("model.mismatchRow", {
                    machine: placement.machine.name,
                    model: `${meters(fit.modelLengthMm)} × ${meters(fit.modelWidthMm)}`,
                    library: `${meters(placement.size.lengthMm)} × ${meters(placement.size.widthMm)}`,
                  }),
                );
                if (mine === generation) setMismatches([...found]);
              }
              group.add(clone);
              if (placement.instanceId === sel) highlight(sel);
              continue;
            } catch {
              // Faller igenom till lådan nedan, men tyst gör det inte.
              absent.push(placement.machine.name);
              if (mine === generation) setMissing([...absent]);
            }
          }

          group.add(footprintBox(THREE, placement, false));
          if (placement.instanceId === sel) highlight(sel);
        }
        if (!sel || !(groups.has(sel) || drawnMeshes.has(sel))) highlight(null);

        /*
         * Kameran ramas in när vyn öppnas och när hallen byter storlek — inte
         * vid varje ändring. Förut hoppade den tillbaka till översikten varje
         * gång en maskin flyttades, och man tappade bort det man tittade på.
         */
        hallSize = { l: hallL, w: hallW };
        const key = `${hallL}x${hallW}`;
        if (mine === generation && key !== framedFor) {
          framedFor = key;
          frameCamera(THREE, camera, controls, hallL, hallW);
        }
      };

      const resize = () => {
        const { clientWidth: w, clientHeight: h } = element;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      const observer = new ResizeObserver(resize);
      observer.observe(element);
      resize();

      let frame = 0;
      const tick = () => {
        frame = requestAnimationFrame(tick);
        if (flight) {
          const k = Math.min(1, (performance.now() - flight.start) / 450);
          const ease = 1 - Math.pow(1 - k, 3);
          camera.position.lerpVectors(flight.from, flight.to, ease);
          controls.target.lerpVectors(flight.targetFrom, flight.targetTo, ease);
          if (k >= 1) flight = null;
        }
        controls.update();
        renderer.render(scene, camera);
      };
      tick();

      api.current = {
        update,
        select,
        floorAt,
        ghost,
        preset,
        orbit,
        zoom,
        dispose: () => {
          cancelAnimationFrame(frame);
          element.removeEventListener("pointerdown", onPointerDown, {
            capture: true,
          });
          observer.disconnect();
          controls.dispose();
          renderer.dispose();
          element.removeChild(renderer.domElement);
        },
      };
      select(selectedId);
      update(config, layout);
    })();

    return () => {
      disposed = true;
      api.current?.dispose();
      api.current = null;
    };
    // Scenen byggs en gång; innehållet uppdateras nedan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Konfigurationen bygger om scenen; en ny markering gör det inte.
  useEffect(() => {
    api.current?.update(config, layout);
  }, [config, layout]);

  useEffect(() => {
    api.current?.select(selectedId);
  }, [selectedId]);

  // Byter kunden språk ska måtten byta med. Scenen byggs inte om i övrigt.
  useEffect(() => {
    api.current?.update(config, layout);
    // Bara språket: konfigurationen har sin egen effekt ovanför.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  const dropMachine = (event: React.DragEvent): Machine | null => {
    const id =
      useConfigStore.getState().draggingMachineId ??
      event.dataTransfer.getData(MACHINE_DRAG_TYPE);
    return id ? (library.machines.find((m) => m.id === id) ?? null) : null;
  };

  const onDragOver = (event: React.DragEvent) => {
    if (!event.dataTransfer.types.includes(MACHINE_DRAG_TYPE)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    const at = api.current?.floorAt(event.clientX, event.clientY) ?? null;
    api.current?.ghost(
      dropMachine(event),
      at ? { x: snap(at.x), y: snap(at.y) } : null,
    );
  };

  const onDrop = (event: React.DragEvent) => {
    api.current?.ghost(null, null);
    // Samma källa som spöket under draget, så att det som syns är det som släpps.
    const id = dropMachine(event)?.id;
    if (!id) return;
    event.preventDefault();
    const at = api.current?.floorAt(event.clientX, event.clientY);
    if (at)
      useConfigStore
        .getState()
        .addMachine(id, { pos: { x: snap(at.x), y: snap(at.y) } });
  };

  const selected =
    layout.placements.find((p) => p.instanceId === selectedId) ?? null;
  /** Den markerade väggen, porten eller zonen. */
  const selectedDrawn = config.drawn.find((d) => d.id === selectedId) ?? null;
  /** Ett ritverktyg är valt: pekaren ritar, den markerar inte. */
  const drawing = tool !== "select" && tool !== "measure";

  return (
    <div
      className="relative h-full w-full"
      onDragOver={onDragOver}
      onDragLeave={() => api.current?.ghost(null, null)}
      onDrop={onDrop}
    >
      <div
        ref={mount}
        className="h-full w-full"
        style={drawing ? { cursor: "crosshair" } : undefined}
      />

      <OrbitPanel
        azimuth={azimuth}
        onPreset={(name) => api.current?.preset(name)}
        onOrbit={(a, p) => api.current?.orbit(a, p)}
        onZoom={(f) => api.current?.zoom(f)}
      />

      {/*
        Samma tipsrad som i planen medan ett verktyg är valt, så att man vet
        vad pekaren gör och hur man kommer ur det.
      */}
      {drawing ? (
        <div className="pointer-events-none absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 border border-accent bg-white px-3 py-1.5 text-xs shadow-sm">
          <span className="kicker text-accent">{toolHelp(t, tool).title}</span>
          <span>{t("model.drawHint")}</span>
          <kbd className="num border border-divider px-1 text-[10px] text-muted">
            Esc
          </kbd>
        </div>
      ) : null}

      {!drawing && selectedDrawn ? (
        <div className="absolute left-1/2 top-3 z-10 flex -translate-x-1/2 items-center gap-2 border border-accent/60 bg-white/60 px-3 py-1.5 text-xs shadow-sm backdrop-blur-sm transition-colors hover:bg-white/95">
          <span className="max-w-[220px] truncate">{selectedDrawn.name}</span>
          <span className="text-muted">{t("model.dragHint")}</span>
          <Tip title={t("cad.turn")} shortcut="R">
            <button
              onClick={() =>
                useConfigStore.getState().turnDrawn(selectedDrawn.id)
              }
              className="border border-divider px-2 py-0.5 hover:border-accent"
              aria-label={t("cad.turn")}
            >
              ↻
            </button>
          </Tip>
          <button
            onClick={() =>
              useConfigStore.getState().removeDrawn(selectedDrawn.id)
            }
            className="px-1 text-muted hover:text-danger"
            aria-label={t("model.removeDrawn")}
            title={t("model.removeDrawn")}
          >
            ×
          </button>
        </div>
      ) : null}

      {!drawing && selected ? (
        <div className="absolute left-1/2 top-3 z-10 flex -translate-x-1/2 items-center gap-2 border border-accent/60 bg-white/60 px-3 py-1.5 text-xs shadow-sm backdrop-blur-sm transition-colors hover:bg-white/95">
          <span className="max-w-[220px] truncate">
            {selected.machine.name}
          </span>
          <span className="text-muted">{t("model.dragHint")}</span>
          <Tip title={t("model.turnLeft")} shortcut="⇧R">
            <button
              onClick={() =>
                useConfigStore.getState().turnMachine(selected.instanceId, -1)
              }
              className="border border-divider px-2 py-0.5 hover:border-accent"
              aria-label={t("model.turnLeft")}
            >
              ↺
            </button>
          </Tip>
          <Tip title={t("model.turnRight")} shortcut="R">
            <button
              onClick={() =>
                useConfigStore.getState().turnMachine(selected.instanceId, 1)
              }
              className="border border-divider px-2 py-0.5 hover:border-accent"
              aria-label={t("model.turnRight")}
            >
              ↻
            </button>
          </Tip>
          <button
            onClick={() =>
              useConfigStore.getState().removeItem(selected.instanceId)
            }
            className="px-1 text-muted hover:text-danger"
            aria-label={t("model.remove")}
          >
            ×
          </button>
        </div>
      ) : null}
      {missing.length > 0 ? (
        <div className="absolute left-2 top-2 max-w-md border border-danger bg-white/95 p-2">
          <div className="kicker mb-1 text-danger">
            {t("model.missingTitle")}
          </div>
          <ul className="space-y-0.5">
            {missing.map((name, i) => (
              <li key={i} className="text-[11px] leading-relaxed text-ink">
                {name}
              </li>
            ))}
          </ul>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            {t("model.missingBody")}
          </p>
        </div>
      ) : mismatches.length > 0 ? (
        <div className="absolute left-2 top-2 max-w-md border border-warn bg-white/95 p-2">
          <div className="kicker mb-1 text-warn">
            {t("model.mismatchTitle")}
          </div>
          <ul className="space-y-0.5">
            {mismatches.map((m, i) => (
              <li key={i} className="text-[11px] leading-relaxed text-ink">
                {m}
              </li>
            ))}
          </ul>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            {t("model.mismatchBody")}
          </p>
        </div>
      ) : null}

      {/*
        Medan modellerna laddas står en vridskiva mitt i vyn i stället för en
        tom yta. Den försvinner så fort scenen är klar.
      */}
      {!loaded ? (
        <div className="anim-fade pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white">
          <HairlineFigure name="turntable" label={t("model.loadingFigure")} className="w-[240px]" />
          <p className="text-sm text-subtle">{status}</p>
        </div>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-2">
        <div className="flex min-w-0 flex-col items-start gap-1">
          <ViewBar note={t("model.note")} />
          <span className="kicker max-w-full rounded bg-white/85 px-1.5 py-0.5 leading-relaxed">
            {status}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Lådan för ett ritat objekt i modellen.
 *
 * Samma funktion ritar det som redan finns och det som dras upp just nu, så
 * att förhandsvisningen har väggens höjd och zonens färg — man ser vad man
 * håller på att få, inte en grå kloss som byter skepnad när man släpper.
 */
function drawnMesh(
  THREE: typeof import("three"),
  object: Pick<DrawnObject, "kind" | "zone" | "x" | "y" | "l" | "w" | "h"> &
    Partial<Pick<DrawnObject, "object" | "cut">>,
): import("three").Mesh {
  const l = object.l / 1000;
  const w = object.w / 1000;
  const h = Math.max(object.h, 1) / 1000;
  /*
   * En vinklad vägg är en triangel på golvet: lådans halva i sitt hörn.
   * Den ritas som en platt yta i samma grå som ytan utanför lokalen.
   */
  if (object.cut) {
    const [a, b, c] = cutTriangle(object, object.cut);
    const shape = new THREE.Shape();
    shape.moveTo(a.x / 1000, a.y / 1000);
    shape.lineTo(b.x / 1000, b.y / 1000);
    shape.lineTo(c.x / 1000, c.y / 1000);
    shape.closePath();
    const geometry = new THREE.ShapeGeometry(shape);
    geometry.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: "#52525b",
        roughness: 0.9,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
      }),
    );
    mesh.position.set(0, 0.008, 0);
    return mesh;
  }
  /*
   * Truck och personal får en enkel form i stället för en låda: en truck
   * med mast och gafflar, en gubbe med kropp och huvud. Testarna bad om att
   * kunna ställa ut "truck, gubbe" och se dem som det de är. Lådan finns
   * kvar osynlig, som den yta man klickar på och som markeringen ritas kring.
   */
  if (object.kind === "object" && (object.object === "truck" || object.object === "person")) {
    const def = objectDef(object.object);
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(l, h, w),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    hit.position.set(object.x / 1000 + l / 2, h / 2, object.y / 1000 + w / 2);
    const body = new THREE.MeshStandardMaterial({ color: def.fill, roughness: 0.7 });
    const dark = new THREE.MeshStandardMaterial({ color: def.stroke, roughness: 0.6 });
    const part = (
      geometry: import("three").BufferGeometry,
      material: import("three").Material,
      x: number,
      y: number,
      z: number,
    ) => {
      const m = new THREE.Mesh(geometry, material);
      // Delarna ritas i lådans lokala system, med origo i lådans mitt.
      m.position.set(x, y - h / 2, z);
      m.castShadow = true;
      hit.add(m);
    };
    if (object.object === "person") {
      const r = Math.min(l, w) / 2;
      part(new THREE.CylinderGeometry(r * 0.55, r * 0.45, h * 0.62, 16), body, 0, h * 0.31, 0);
      part(new THREE.SphereGeometry(r * 0.32, 16, 12), dark, 0, h * 0.75, 0);
      part(new THREE.CylinderGeometry(r * 0.7, r * 0.6, h * 0.08, 16), dark, 0, h * 0.6, 0);
    } else {
      // Längs den längre sidan; gafflarna åt +x (eller +z).
      const alongX = l >= w;
      const L = alongX ? l : w;
      const W = alongX ? w : l;
      const at = (a: number, y: number, b: number): [number, number, number] =>
        alongX ? [a, y, b] : [b, y, a];
      const box = (dl: number, dh: number, dw: number) =>
        alongX ? new THREE.BoxGeometry(dl, dh, dw) : new THREE.BoxGeometry(dw, dh, dl);
      const bodyL = L * 0.62;
      part(box(bodyL, h * 0.35, W), body, ...at(-L / 2 + bodyL / 2, h * 0.2, 0));
      // Skyddstak på fyra stolpar.
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          part(box(0.06, h * 0.55, 0.06), dark, ...at(-L / 2 + bodyL / 2 + sx * bodyL * 0.3, h * 0.65, sz * W * 0.4));
      part(box(bodyL * 0.7, 0.05, W * 0.9), dark, ...at(-L / 2 + bodyL / 2, h * 0.93, 0));
      // Mast och gafflar.
      part(box(0.12, h, W * 0.7), dark, ...at(-L / 2 + bodyL + 0.06, h * 0.5, 0));
      const forkL = L - bodyL - 0.12;
      for (const sz of [-1, 1])
        part(box(forkL, 0.05, 0.12), dark, ...at(L / 2 - forkL / 2, 0.1, sz * W * 0.22));
    }
    return hit;
  }

  // Övriga objekt — pelare, pallställ, bänkar — står i sin höjd och färg.
  if (object.kind === "object") {
    const def = objectDef(object.object);
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(l, h, w),
      new THREE.MeshStandardMaterial({
        color: def.fill,
        roughness: 0.8,
        transparent: true,
        opacity: 0.9,
      }),
    );
    mesh.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(mesh.geometry),
        new THREE.LineBasicMaterial({ color: def.stroke }),
      ),
    );
    mesh.position.set(object.x / 1000 + l / 2, h / 2, object.y / 1000 + w / 2);
    return mesh;
  }
  // Zonerna tar sin färg ur katalogen, så att en ny sorts zon syns i
  // modellen med samma färg som i planen utan en rad här.
  const colour =
    object.kind === "zone"
      ? ["outside", "angled"].includes(zoneDef(object.zone).id)
        ? "#52525b"
        : zoneDef(object.zone).tint
      : object.kind === "door"
        ? "#2f5f8a"
        : "#c8ccd1";
  const flat = object.kind === "zone";
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(l, flat ? 0.01 : h, w),
    new THREE.MeshStandardMaterial({
      color: colour,
      roughness: 0.9,
      transparent: object.kind !== "wall",
      opacity:
        object.kind === "wall" ? 1 : object.kind === "door" ? 0.35 : 0.55,
    }),
  );
  mesh.position.set(
    object.x / 1000 + l / 2,
    flat ? 0.006 : h / 2,
    object.y / 1000 + w / 2,
  );
  return mesh;
}

/**
 * Det som dras upp just nu: objektet som det kommer att se ut, med en
 * kontur i accentfärgen runt om så att man ser kanterna mot golvet och mot
 * maskinerna bakom.
 */
function draftGhost(
  THREE: typeof import("three"),
  kind: DrawnKind,
  zone: ZoneId | undefined,
  box: Box,
): import("three").Object3D {
  const mesh = drawnMesh(THREE, { ...box, kind, zone, h: draftHeight(kind) });
  const material = mesh.material as import("three").MeshStandardMaterial;
  material.transparent = true;
  material.opacity = kind === "wall" ? 0.6 : 0.45;
  material.depthWrite = false;
  mesh.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry),
      new THREE.LineBasicMaterial({ color: 0x5980a6 }),
    ),
  );
  return mesh;
}

/** Släpper geometrin i en förhandsvisning som tagits ur scenen. */
function disposeTree(object: import("three").Object3D) {
  object.traverse((node) => {
    const mesh = node as import("three").Mesh;
    mesh.geometry?.dispose();
  });
}

/**
 * Ställer modellen på golvet i maskinens hörn — i sin verkliga storlek.
 *
 * Modellen skalas INTE till det deklarerade måttet. Den kommer måttriktig ur
 * STEP:en, och att töja den för att fylla ut en siffra i biblioteket vore att
 * rita något som inte finns: en tre meter lång rullbana sträckt till tolv fick
 * rullar som var fyra gånger för stora. Skiljer sig måtten är det datan som
 * är fel, inte modellen, och då ska skillnaden synas — inte döljas med en
 * förvrängning. Avvikelsen rapporteras uppåt.
 */
function alignToFootprint(
  THREE: typeof import("three"),
  object: import("three").Object3D,
  placement: Placement,
): { modelLengthMm: number; modelWidthMm: number } | null {
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  if (size.x < 1e-4 || size.z < 1e-4) return null;

  const after = new THREE.Box3().setFromObject(object);
  object.position.x -= after.min.x;
  object.position.z -= after.min.z;
  object.position.y -= after.min.y;

  const along = placement.rotation % 180 === 0;
  return {
    modelLengthMm: Math.round((along ? size.x : size.z) * 1000),
    modelWidthMm: Math.round((along ? size.z : size.x) * 1000),
  };
}

/**
 * En maskin med steglös längd byggd av sektioner.
 *
 * Rullbanan levereras i sektioner om högst sex meter. Att töja en uppmätt
 * modell till kundens längd gav jätterullar; i stället läggs modellen ut i
 * så många sektioner som behövs, var och en nära sin verkliga längd.
 */
function tileSections(
  THREE: typeof import("three"),
  oriented: import("three").Object3D,
  lengthMm: number,
): import("three").Object3D {
  oriented.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(oriented);
  const section = box.max.x - box.min.x;
  const total = lengthMm / 1000;
  if (section < 1e-3 || Math.abs(section - total) <= total * 0.05)
    return oriented;
  const n = Math.max(1, Math.round(total / section));
  const scale = total / (n * section);
  const group = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const piece = new THREE.Group();
    piece.add(i === 0 ? oriented : oriented.clone(true));
    piece.scale.x = scale;
    piece.position.x = i * section * scale;
    group.add(piece);
  }
  return group;
}

/** Fotavtryck som låda, för maskiner utan modell. */
function footprintBox(
  THREE: typeof import("three"),
  placement: Placement,
  selected: boolean,
) {
  const l = placement.bbox.l / 1000;
  const w = placement.bbox.w / 1000;
  const h = Math.max(placement.size.heightMm, 200) / 1000;

  const group = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(l, h, w),
    new THREE.MeshStandardMaterial({
      // Samma stålblå som modellerna; hjälpobjekten ljusare så att de skiljer sig.
      color: placement.aux ? "#8a9bad" : MACHINE_TINT,
      roughness: 0.8,
      transparent: placement.aux,
      opacity: placement.aux ? 0.75 : 1,
    }),
  );
  mesh.position.set(l / 2, h / 2, w / 2);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry),
    new THREE.LineBasicMaterial({ color: selected ? 0x5980a6 : 0x1d1f20 }),
  );
  edges.position.copy(mesh.position);
  group.add(edges);
  return group;
}

function frameCamera(
  THREE: typeof import("three"),
  camera: import("three").PerspectiveCamera,
  controls: { target: import("three").Vector3; update: () => void },
  hallL: number,
  hallW: number,
) {
  /*
   * Måttlagret ligger utanför hallen: mätstickan bortom bortre kanten,
   * längdkedjan framför närkanten, bredd- och höjdkedjan utanför sidorna.
   * Ramas bara hallen in hamnar måtten utanför bild, och då finns de inte
   * för den som öppnar vyn. Marginalen är den som lagret faktiskt tar.
   */
  const MARGIN = 7;
  const centre = new THREE.Vector3(hallL / 2, 0, hallW / 2);
  const span = Math.max(hallL, hallW) + MARGIN * 2;
  camera.position.set(
    centre.x - span * 0.55,
    span * 0.5,
    centre.z + span * 0.75,
  );
  controls.target.copy(centre);
  controls.update();
}

/**
 * Synlig orbitkontroll: en kompass som visar åt vilket håll man tittar, pilar
 * som vrider och lutar kameran, zoom, och de vanligaste vinklarna som knappar.
 *
 * Musens orbit finns kvar, men den är osynlig — den som inte vet att man kan
 * dra med höger musknapp hittar den aldrig. Här ser man vad som går att göra.
 */
function OrbitPanel({
  azimuth,
  onPreset,
  onOrbit,
  onZoom,
}: {
  azimuth: number;
  onPreset: (name: CameraPreset) => void;
  onOrbit: (azimuthDeg: number, polarDeg: number) => void;
  onZoom: (factor: number) => void;
}) {
  const t = useT();
  const arrow = (
    label: string,
    d: string,
    onClick: () => void,
    className: string,
  ) => (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`absolute flex h-7 w-7 items-center justify-center rounded-full text-steel hover:bg-accent hover:text-white ${className}`}
    >
      <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
        <path d={d} />
      </svg>
    </button>
  );

  return (
    /*
     * Halvgenomskinlig, så att scenen syns bakom: panelen ligger över
     * modellen och ska inte skymma den. Under musen blir den tydlig igen.
     */
    <div className="absolute right-3 top-3 z-10 flex w-[132px] flex-col items-center gap-2 border border-divider/60 bg-white/40 p-2 shadow-sm backdrop-blur-[2px] transition-colors hover:bg-white/90">
      <div className="kicker">{t("model.orbit")}</div>
      <div className="relative h-[104px] w-[104px] rounded-full border border-divider/70 bg-paper/40">
        {/* Kompassen: pilen pekar längs hallen (X), i den riktning kameran tittar. */}
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0"
          style={{ transform: `rotate(${-azimuth}deg)` }}
        >
          <circle cx="50" cy="50" r="30" fill="none" stroke="#d4d4d7" />
          <path d="M50 22 L55 50 L50 46 L45 50Z" fill="#2f5f8a" />
          <path d="M50 78 L55 50 L50 54 L45 50Z" fill="#d4d4d7" />
          <text x="50" y="16" textAnchor="middle" fontSize="9" fill="#2f5f8a">
            X
          </text>
        </svg>
        {arrow(
          t("model.tiltUp"),
          "M6 2 L11 9 L1 9Z",
          () => onOrbit(0, -15),
          "left-1/2 top-0 -translate-x-1/2",
        )}
        {arrow(
          t("model.tiltDown"),
          "M6 10 L11 3 L1 3Z",
          () => onOrbit(0, 15),
          "bottom-0 left-1/2 -translate-x-1/2",
        )}
        {arrow(
          t("model.rotateLeft"),
          "M2 6 L9 1 L9 11Z",
          () => onOrbit(-45, 0),
          "left-0 top-1/2 -translate-y-1/2",
        )}
        {arrow(
          t("model.rotateRight"),
          "M10 6 L3 1 L3 11Z",
          () => onOrbit(45, 0),
          "right-0 top-1/2 -translate-y-1/2",
        )}
        <button
          onClick={() => onPreset("overview")}
          title={t("model.view.overview")}
          className="kicker absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border border-divider bg-white/70 hover:border-accent"
        >
          {t("model.fit")}
        </button>
      </div>
      <div className="flex w-full gap-1">
        <button
          onClick={() => onZoom(0.8)}
          className="flex-1 border border-divider py-0.5 text-sm hover:border-accent"
          aria-label={t("model.zoomIn")}
          title={t("model.zoomIn")}
        >
          +
        </button>
        <button
          onClick={() => onZoom(1.25)}
          className="flex-1 border border-divider py-0.5 text-sm hover:border-accent"
          aria-label={t("model.zoomOut")}
          title={t("model.zoomOut")}
        >
          −
        </button>
      </div>
      <div className="grid w-full grid-cols-1 gap-1">
        {(["overview", "top", "infeed", "side", "outfeed"] as const).map(
          (name) => (
            <button
              key={name}
              onClick={() => onPreset(name)}
              className="border border-divider/70 bg-white/30 px-1 py-0.5 text-left text-[11px] hover:border-accent hover:bg-white hover:text-accent"
            >
              {t(`model.view.${name}`)}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

/* ── Måttsättning i modellen ──────────────────────────────────────────── */

/**
 * En siffra som alltid vänder sig mot kameran.
 *
 * Måtten ska gå att läsa från vilket håll man än vrider vyn, och en text
 * lagd i rummet står på huvudet halva varvet. Sprites vänder sig alltid
 * rätt. Stödkanten mot golvets färg gör att siffran syns också där den
 * hamnar ovanpå ett rutnät eller en zon.
 */
function dimLabel(
  THREE: typeof import("three"),
  text: string,
  height: number,
  colour = "#2f5f8a",
) {
  const FONT = 48;
  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) return null;
  const font = `600 ${FONT}px "Barlow Condensed", Barlow, sans-serif`;
  measure.font = font;
  const w = Math.ceil(measure.measureText(text).width) + 24;
  const h = FONT + 20;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.font = font;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#eceef0";
  ctx.lineWidth = 9;
  ctx.strokeText(text, 12, h / 2);
  ctx.fillStyle = colour;
  ctx.fillText(text, 12, h / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    }),
  );
  sprite.scale.set((w / h) * height, height, 1);
  sprite.renderOrder = 20;
  return sprite;
}

/**
 * Måttlagret: rutnät i meter, mätsticka, och måttkedjor för anläggningens
 * längd, bredd och höjd.
 *
 * Utan det är modellvyn en bild. Kedjorna ligger i marginalen med tunna
 * förlängningslinjer ut till det de mäter — en kedja dragen tvärs över
 * anläggningen korsar alltid en maskin eller en zon, och då går den inte
 * att läsa av. Samma uppställning som på en riktig ritning.
 */
function buildDimensions(
  THREE: typeof import("three"),
  cfg: Configuration,
  result: LayoutResult,
  t: (key: string, vars?: Record<string, string | number>) => string,
) {
  const group = new THREE.Group();
  const L = cfg.hall.lengthMm / 1000;
  const W = cfg.hall.widthMm / 1000;
  const CLEAR = cfg.hall.clearHeightMm / 1000;
  const ACCENT = 0x5980a6;
  const m = (v: number) => `${v.toFixed(1).replace(".", ",")} m`;

  const add = (
    sprite: ReturnType<typeof dimLabel>,
    x: number,
    y: number,
    z: number,
  ) => {
    if (!sprite) return;
    sprite.position.set(x, y, z);
    group.add(sprite);
  };

  /** Linjer på ett och samma material, så att lagret kostar ett anrop. */
  const solid: number[] = [];
  const seg = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
  ) => solid.push(x1, y1, z1, x2, y2, z2);

  /* Grövre linjer var femte meter, ovanpå metersrutnätet. */
  const major: number[] = [];
  for (let x = 0; x <= L + 0.001; x += 5) major.push(x, 0.004, 0, x, 0.004, W);
  for (let z = 0; z <= W + 0.001; z += 5) major.push(0, 0.004, z, L, 0.004, z);
  const majorGeom = new THREE.BufferGeometry();
  majorGeom.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(major, 3),
  );
  group.add(
    new THREE.LineSegments(
      majorGeom,
      new THREE.LineBasicMaterial({
        color: 0x97a0aa,
        transparent: true,
        opacity: 0.75,
      }),
    ),
  );

  /* Mätsticka längs bortre kanten: 1 m-streck, siffra var femte meter. */
  const RY = -2.2;
  const bar = Math.min(20, L);
  seg(0, 0.02, RY, bar, 0.02, RY);
  for (let x = 0; x <= bar + 0.001; x += 1) {
    const big = Math.abs(x % 5) < 0.001;
    seg(x, 0.02, RY, x, 0.02, RY - (big ? 0.9 : 0.45));
    if (big)
      add(dimLabel(THREE, String(x), 0.75, "#2f5f8a"), x, 0.06, RY - 1.7);
  }
  add(
    dimLabel(THREE, t("model.scaleUnit"), 0.7, "#2f5f8a"),
    bar + 1.3,
    0.06,
    RY - 0.9,
  );

  /* Metertal längs hallens vänstra kant, så att djupet går att läsa av. */
  // Räknat från nedre vänstra hörnet, som i planen (se lib/coords).
  for (let k = 10; k <= W - 1; k += 10) {
    add(dimLabel(THREE, String(k), 0.7, "#8e949c"), -1.2, 0.06, W - k);
  }

  const b = result.bounds;
  if (b && b.l > 0) {
    const x0 = b.x / 1000;
    const x1 = (b.x + b.l) / 1000;
    const z0 = b.y / 1000;
    const z1 = (b.y + b.w) / 1000;

    /*
     * Kedjorna ligger tätt intill anläggningen, inte vid hallens kanter.
     * På en platt ritning hör de hemma i marginalen; här kan kunden vrida
     * och zooma, och ett mått som ligger tio meter från det det mäter går
     * inte att läsa av när man gått nära. Höjdskillnaden mot maskinerna
     * gör att kedjan ändå inte korsar något.
     */
    const CZ = z1 + 1.3;
    seg(x0, 0.02, z1, x0, 0.02, CZ);
    seg(x1, 0.02, z1, x1, 0.02, CZ);
    seg(x0, 0.02, CZ, x1, 0.02, CZ);
    seg(x0, 0.02, CZ - 0.45, x0, 0.02, CZ + 0.45);
    seg(x1, 0.02, CZ - 0.45, x1, 0.02, CZ + 0.45);
    add(
      dimLabel(THREE, m(b.l / 1000), 0.95, "#2f5f8a"),
      (x0 + x1) / 2,
      0.06,
      CZ + 1.1,
    );

    /* Bredd: kedja vid hallens högra kant. */
    const CX = x1 + 1.3;
    seg(x1, 0.02, z0, CX, 0.02, z0);
    seg(x1, 0.02, z1, CX, 0.02, z1);
    seg(CX, 0.02, z0, CX, 0.02, z1);
    seg(CX - 0.45, 0.02, z0, CX + 0.45, 0.02, z0);
    seg(CX - 0.45, 0.02, z1, CX + 0.45, 0.02, z1);
    add(
      dimLabel(THREE, m(b.w / 1000), 0.95, "#2f5f8a"),
      CX + 1.7,
      0.06,
      (z0 + z1) / 2,
    );

    /*
     * Höjd: kedjan står vid den högsta maskinen, inte vid anläggningens
     * ände. Det är den maskinen frågan gäller — får den plats under taket?
     * — och en kedja vid en rullbana som är en meter hög svarar inte på
     * den. Den fria höjden ritas streckad i samma snitt, så att marginalen
     * syns direkt.
     */
    const tall = result.placements.reduce<
      (typeof result.placements)[number] | null
    >(
      (best, p) =>
        !p.aux && (!best || p.size.heightMm > best.size.heightMm) ? p : best,
      null,
    );
    if (tall) {
      const HX = tall.bbox.x / 1000 - 1.1;
      const HZ = (tall.bbox.y + tall.bbox.w) / 1000;
      const h = tall.size.heightMm / 1000;
      seg(HX, 0, HZ, HX, h, HZ);
      seg(HX - 0.45, 0, HZ, HX + 0.45, 0, HZ);
      seg(HX - 0.45, h, HZ, HX + 0.45, h, HZ);
      add(dimLabel(THREE, m(h), 0.9, "#2f5f8a"), HX - 1.3, h / 2, HZ);

      const dashed: number[] = [HX - 0.3, CLEAR, HZ, HX + 3.2, CLEAR, HZ];
      const dashGeom = new THREE.BufferGeometry();
      dashGeom.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(dashed, 3),
      );
      const dash = new THREE.LineSegments(
        dashGeom,
        new THREE.LineDashedMaterial({
          color: ACCENT,
          dashSize: 0.35,
          gapSize: 0.25,
          transparent: true,
          opacity: 0.75,
        }),
      );
      dash.computeLineDistances();
      group.add(dash);
      add(
        dimLabel(
          THREE,
          t("model.clearHeight", { h: CLEAR.toFixed(1).replace(".", ",") }),
          0.7,
          "#2f5f8a",
        ),
        HX - 2.4,
        CLEAR,
        HZ,
      );
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(solid, 3));
  group.add(
    new THREE.LineSegments(
      geom,
      new THREE.LineBasicMaterial({ color: ACCENT }),
    ),
  );
  return group;
}
