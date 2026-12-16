"use client";

import { create } from "zustand";
import { computeLayout } from "@/lib/layout";
import {
  BUILTIN_LIBRARY,
  getMachine,
  makeLibrary,
  type MachineLibrary,
} from "@/lib/library";
import { defaultConfig, lineItem, templateConfig } from "@/lib/templates";
import { syncHallShape } from "@/lib/hallShape";
import { isLocale, preferredLocale, type Locale } from "@/lib/i18n/locale";
import { translate } from "@/lib/i18n/translate";
import { claimedBox, defaultStartPoint, freeSpot } from "@/lib/solver";
import { besideAnchor } from "@/lib/companions";
import { AREA_ORDER, migrateArea, type Area } from "@/lib/areas";
import {
  allIds,
  connectedLine,
  duplicateIds,
  existing,
  removeIds,
  rotateIds,
  translateIds,
  turnCut,
} from "@/lib/selection";
import type { ObjectId } from "@/lib/objects";
import { fitToPackage } from "@/lib/packageLength";
import { MAX_DRAWN } from "@/lib/drawing";

/**
 * Delarna inuti ett steg. Vilka som står öppna ligger i butiken, inte i
 * panelen, så att det överlever ett byte av steg och tillbaka.
 */
export type SectionId =
  | "hall"
  | "walls"
  | "zones"
  | "objects"
  | "underlay"
  | "machines"
  | "line";
import { localizeMachines } from "@/lib/machineText";
import {
  describeChange,
  logEntry,
  LOG_LIMIT,
  type LogEntry,
  type LogKind,
} from "@/lib/projectLog";
import { migrateDrawn, type ZoneId } from "@/lib/zones";
import { ZONE_LABEL_SV } from "@/lib/drawing";
import type {
  ConfigPatch,
  Configuration,
  Dimension,
  DrawnObject,
  LayoutResult,
  LineItem,
  Machine,
  ParameterValue,
  Rotation,
  Vec2,
} from "@/lib/types";

const HISTORY_LIMIT = 60;
const STORAGE_KEY = "inkab.config.v1";
/**
 * Utkastet som låg här när en delningslänk öppnades. En länk skriver över
 * det som fanns, och utan den här nyckeln vore det arbetet borta utan att
 * någon frågat. Bannern erbjuder att gå tillbaka.
 */
const RESCUE_KEY = "inkab.config.before-share";
/** Projektets logg. Ligger vid sidan av konfigurationen, se lib/projectLog.ts. */
const LOG_KEY = "inkab.log.v1";
/** Ytor kunden själv har bockat av. Per webbläsare, se lib/areas.ts. */
const AREAS_KEY = "inkab.areas.v1";
/** Kundens språkval. Ligger vid sidan av konfigurationen: det är en läsare, inte en anläggning. */
const LOCALE_KEY = "inkab.locale";
/** Planritningen som underlag. Se Underlay. */
const UNDERLAY_KEY = "inkab.underlay.v1";

/**
 * Kundens egen planritning, inlagd under layouten.
 *
 * Verktyget ritar med räta vinklar, och en lokal med sneda väggar, pelare
 * i rader och maskiner som redan står är mycket att rita av för hand. Med
 * ritningen som underlag syns allt det direkt, och kunden ritar in det som
 * regelverket ska känna till — en vinklad vägg, pelarna — ovanpå.
 *
 * Underlaget ligger i webbläsaren och inte i konfigurationen: en bild är för
 * stor för en delningslänk, och den är kundens egen. Den följer inte med
 * offerten.
 */
export type Underlay = {
  /** Bilden som data-URL. */
  src: string;
  name: string;
  /** Övre vänstra hörnet i hallen, mm. */
  x: number;
  y: number;
  /** Hur bred bilden är i hallen, mm. Höjden följer bildens proportioner. */
  widthMm: number;
  /** Bildens proportioner, höjd / bredd. */
  aspect: number;
  opacity: number;
};

function persistUnderlay(underlay: Underlay | null) {
  if (typeof window === "undefined") return;
  try {
    if (underlay)
      window.localStorage.setItem(UNDERLAY_KEY, JSON.stringify(underlay));
    else window.localStorage.removeItem(UNDERLAY_KEY);
  } catch {
    // En stor bild ryms inte alltid; den gäller då bara sessionen ut.
  }
}

/*
 * Ritverktygen.
 *
 * Zonerna hade förut ett verktyg var — "truck" och "nogo". Nu finns ett
 * zonverktyg, och vilken sorts zon man ritar står i `zoneKind`. Den som vill
 * lägga till en sorts zon lägger en rad i lib/zones, inte ett verktyg här.
 */
export type Tool = "select" | "wall" | "door" | "zone" | "object" | "measure";
/*
 * Två vyer: ritningen och modellen.
 *
 * Däremellan fanns en isometrisk vy, ritad av samma SVG med maskinerna som
 * lådor sedda snett uppifrån. Den svarade på samma fråga som modellvyn —
 * hur står det till i rummet — men med klossar i stället för maskinerna,
 * och den kostade en egen uppsättning projektioner genom hela ritlagret.
 */
export type ViewMode = "2d" | "model";

type Screen = "onboarding" | "configurator" | "quote";

/**
 * Vad som hände när sidan öppnades med en delningslänk. Null betyder att
 * ingen länk var med — inte att allt gick bra.
 */
export type ShareNotice =
  | { kind: "loaded"; reference: string; hadLocalDraft: boolean }
  | { kind: "unreadable" }
  | { kind: "invalid" }
  /** Ett nytt projekt har startats; det förra ligger kvar att ta tillbaka. */
  | { kind: "newProject"; previousName: string };

type State = {
  config: Configuration;
  layout: LayoutResult;
  /** Aktivt maskinbibliotek, hämtat från servern så att admins ändringar slår igenom. */
  library: MachineLibrary;
  libraryLoaded: boolean;
  past: Configuration[];
  future: Configuration[];

  screen: Screen;
  view: ViewMode;
  tool: Tool;
  /** Sorts zon som zonverktyget ritar. Se lib/zones. */
  zoneKind: ZoneId;
  /** Sorts objekt som objektverktyget ställer ut. Se lib/objects. */
  objectKind: ObjectId;
  /**
   * Det som är markerat, i den ordning det markerades.
   *
   * Förut kunde bara ett objekt vara markerat. `selectedId` finns kvar som
   * det senast markerade — inspektorn, handtagen och tangenterna som gäller
   * ett objekt utgår från det — medan flytt, vridning och borttagning
   * gäller hela markeringen.
   */
  selectedIds: string[];
  selectedId: string | null;
  /** Flödespilarna på maskinerna i planen. Se CadView. */
  showFlow: boolean;
  underlay: Underlay | null;
  inspectorOpen: boolean;
  aiOpen: boolean;
  diagnosticsOpen: boolean;
  showZones: boolean;
  hydrated: boolean;
  /** Språket gränssnittet visas på. Se lib/i18n. */
  locale: Locale;
  /**
   * Maskinen som just nu dras ur katalogen, medan den dras.
   *
   * Ritningen ritar dess fotavtryck under pekaren så att man ser vad man
   * får innan man släpper. Släppet självt bär id:t i dataTransfer —
   * webbläsaren låter ingen läsa det under dragover, bara vid drop.
   */
  draggingMachineId: string | null;
  shareNotice: ShareNotice | null;
  /** Vad som hänt i projektet, äldst först. */
  log: LogEntry[];
  /**
   * Offerten som är öppnad, när en är det.
   *
   * Priset räknas på servern med just den offertens rabatt, och att spara
   * skriver tillbaka till samma rad i stället för att lägga en kopia bredvid.
   */
  proposalId: string | null;
  /** Offertrutan, öppen från stegets panel. */
  submitOpen: boolean;
  /**
   * Senaste inskickningen av det här projektet: referens, när och vilken
   * gång i ordningen. Knappen blir då "Skicka uppdatering".
   */
  submission: { reference: string; at: string; version: number } | null;
  /** Ytan som är öppen i högerpanelen. Se lib/areas.ts. */
  area: Area;
  /** Utfällda delar i stegets panel. Se SectionId. */
  openSections: SectionId[];
  /** Ytor kunden har bockat av för hand. */
  confirmedAreas: Area[];
};

type Actions = {
  setScreen: (s: Screen) => void;
  setView: (v: ViewMode) => void;
  setTool: (t: Tool) => void;
  /** Väljer zonsort. Växlar samtidigt till zonverktyget, för det är varför man väljer. */
  setZoneKind: (zone: ZoneId) => void;
  /** Byter sort på en redan ritad zon, och döper om den om namnet var det förvalda. */
  setDrawnZone: (id: string, zone: ZoneId, label?: string) => void;
  /**
   * Markerar ett objekt. Med `toggle` läggs det till eller tas bort ur
   * markeringen i stället för att ersätta den — skift- och ctrl-klick.
   */
  select: (id: string | null, options?: { toggle?: boolean }) => void;
  /** Ersätter markeringen. Med `add` läggs de till det som redan är markerat. */
  selectMany: (ids: string[], options?: { add?: boolean }) => void;
  selectAll: () => void;
  /** Markerar hela linjen som maskinen står i. */
  selectLine: (instanceId: string) => void;
  /**
   * Ett drag är ett steg att ångra.
   *
   * Mellan början och slut skrivs ändringarna in utan att lägga sig i
   * historiken; när draget släpps blir hela draget ett enda steg. Förut blev
   * varje musrörelse ett eget steg, och en förflyttning krävde tjugo Ctrl+Z.
   */
  beginGesture: () => void;
  endGesture: () => void;
  /** Flyttar allt markerat. Under ett drag räknat från dragets början. */
  moveSelection: (delta: Vec2) => void;
  /** Vrider allt markerat som en enhet, ett kvarts varv per steg. */
  turnSelection: (steps: number) => void;
  removeSelection: () => void;
  /** Kopierar det markerade och markerar kopian. */
  duplicateSelection: () => void;
  toggleFlow: () => void;
  /** Lägger in, ändrar eller (med null) tar bort planritningen. */
  setUnderlay: (underlay: Partial<Underlay> | null) => void;
  setObjectKind: (object: ObjectId) => void;
  toggleInspector: () => void;
  toggleAi: (open?: boolean) => void;
  toggleDiagnostics: (open?: boolean) => void;
  toggleZones: () => void;
  /** Öppnar en yta i högerpanelen och släpper markeringen, så att ytan syns. */
  setArea: (area: Area) => void;
  toggleSection: (id: SectionId) => void;
  confirmArea: (area: Area) => void;
  setDraggingMachine: (machineId: string | null) => void;
  setLocale: (locale: Locale) => void;

  setLibrary: (machines: Machine[]) => void;
  /** Skriver en rad i projektloggen. */
  note: (kind: LogKind, text: string, detail?: string) => void;
  setLog: (entries: LogEntry[]) => void;
  setProposalId: (id: string | null) => void;
  setSubmitOpen: (open: boolean) => void;
  /** Kallas när en inskickning gått igenom. */
  recordSubmission: (reference: string) => void;
  clearLog: () => void;
  load: (
    config: Configuration,
    options?: {
      resetHistory?: boolean;
      note?: string;
      /** Behåll ytornas avbockningar — bara när det är samma projekt som laddas om. */
      keepProgress?: boolean;
    },
  ) => void;
  update: (recipe: (draft: Configuration) => void) => void;
  /**
   * Lägger till en maskin.
   *
   * Med `pos` hamnar den där — maskinens mitt i punkten, för det är den man
   * siktar med när man släpper. Utan `pos` läggs den på ledig yta, eller
   * bredvid maskinen `beside` när den anges.
   *
   * Delmaskiner som maskinen kräver (`requires`) och som inte redan står i
   * layouten läggs in samtidigt, intill den, i samma ångra-steg.
   */
  addMachine: (
    machineId: string,
    options?: { atIndex?: number; pos?: Vec2; beside?: string },
  ) => void;
  removeItem: (instanceId: string) => void;
  moveItem: (instanceId: string, toIndex: number) => void;
  toggleOption: (instanceId: string, optionId: string) => void;
  setVariant: (instanceId: string, variantId: string) => void;
  /** Flyttar maskinen till en ny position i hallen, mm. */
  moveMachine: (instanceId: string, pos: Vec2) => void;
  /** Vrider ett kvarts varv i taget. +1 medurs, -1 moturs. */
  turnMachine: (instanceId: string, steps: number) => void;
  mirrorMachine: (instanceId: string) => void;
  setLength: (instanceId: string, lengthMm: number) => void;
  /** Ställer in maskinens längd efter paketet. Se lib/packageLength. */
  fitMachineToPackage: (instanceId: string) => void;
  /** Kundens anteckning om maskinen. Tom text tar bort den. */
  setNote: (instanceId: string, note: string) => void;
  setParameter: (
    instanceId: string,
    parameterId: string,
    value: ParameterValue,
  ) => void;
  nudge: (instanceId: string, delta: Vec2) => void;
  addDrawn: (obj: DrawnObject) => void;
  updateDrawn: (id: string, patch: Partial<DrawnObject>) => void;
  /** Vrider ett ritat objekt ett kvarts varv kring sin mitt. */
  turnDrawn: (id: string) => void;
  removeDrawn: (id: string) => void;
  /** Sparar ett mått på ritningen och markerar det. */
  addDimension: (dimension: Dimension) => void;
  updateDimension: (id: string, patch: Partial<Omit<Dimension, "id">>) => void;
  removeDimension: (id: string) => void;
  clearDrawn: () => void;
  applyPatch: (patch: ConfigPatch) => void;

  dismissShareNotice: () => void;
  /** Går tillbaka till utkastet som delningslänken skrev över. */
  restorePreviousDraft: () => boolean;
  /**
   * Startar ett nytt projekt. Det som var öppet sparas som räddningskopia och
   * kan tas tillbaka från notisen, så att knappen aldrig kostar någon arbete.
   */
  newProject: (config: Configuration, note: string) => void;

  undo: () => void;
  redo: () => void;
  hydrate: () => void;
};

/** Djupkopia utan beroenden; konfigurationen är ren JSON. */
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));

/** Autosparat utkast, eller null om det saknas eller är obrukbart. */
function readLocalDraft(): Configuration | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Configuration;
    if (parsed?.version !== 1) return null;
    /*
     * Ett utkast sparat innan zonerna blev en katalog bär de gamla
     * objekttyperna. Det går genom samma migrering som en delningslänk, så
     * att en kund som återvänder till sitt arbete får sina zoner tillbaka.
     */
    parsed.drawn = (parsed.drawn ?? []).map(migrateDrawn);
    return parsed;
  } catch {
    return null;
  }
}

function persist(config: Configuration) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Privat läge eller full kvot — autospar är en bekvämlighet, inte ett krav.
  }
}

/** Ytornas avbockningar hör till utkastet som ligger i webbläsaren, se load. */
function persistAreas(areas: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AREAS_KEY, JSON.stringify(areas));
  } catch {
    /* bocken sätts igen nästa gång — inget går förlorat */
  }
}

function persistLog(log: LogEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOG_KEY, JSON.stringify(log));
  } catch {
    /* samma sak: loggen är ett underlag, inte ett krav för att arbeta */
  }
}

function readLog(): LogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOG_KEY);
    const parsed = raw ? (JSON.parse(raw) as LogEntry[]) : [];
    return Array.isArray(parsed) ? parsed.slice(-LOG_LIMIT) : [];
  } catch {
    return [];
  }
}

/** Maskinerna som de kom från servern, på svenska. Se setLibrary. */
let sourceMachines: Machine[] = BUILTIN_LIBRARY.machines;

/**
 * Standardritningen som ingen ännu rört, eller null när kunden har en egen.
 *
 * Den byggs innan serverns katalog hunnit laddas, alltså med det inbyggda
 * bibliotekets mått. När katalogen kommer byggs den om med de riktiga måtten
 * (se setLibrary) — annars öppnade "Fortsätt" en ritning där maskinerna
 * krockade. Startsidan använder den också för att avgöra om det finns ett
 * påbörjat projekt att fortsätta med.
 */
let pristineConfig: Configuration | null = null;

/** Sant när konfigurationen är den orörda standardritningen. */
export function isPristine(config: Configuration): boolean {
  return config === pristineConfig;
}

export const useConfigStore = create<State & Actions>((set, get) => {
  const initial = defaultConfig();
  pristineConfig = initial;
  /** Konfigurationen när pågående drag började, eller null. Se beginGesture. */
  let gestureBase: Configuration | null = null;

  /**
   * Skriver en rad utan att röra ångra-historiken. Loggen är inte en del av
   * konfigurationen: att ta tillbaka en ändring är också något som hände.
   */
  const note = (entry: LogEntry) => {
    const log = [...get().log, entry].slice(-LOG_LIMIT);
    set({ log });
    persistLog(log);
  };

  /** Regelverkets texter på det språk kunden valt just nu. */
  const t = () => {
    const locale = get().locale;
    return (key: string, vars?: Record<string, string | number>) =>
      translate(locale, key, vars);
  };

  const commit = (proposed: Configuration) => {
    const { config, past, library } = get();
    // Hallens form följer hallens mått: urtagen byggs om när måtten ändras.
    const next = syncHallShape(config, proposed, t()("zone.outside"));
    if (gestureBase) {
      // Mitt i ett drag: syns direkt, sparas och loggas när draget släpps.
      set({ config: next, layout: computeLayout(next, library, t()) });
      return;
    }
    set({
      config: next,
      layout: computeLayout(next, library, t()),
      past: [...past, config].slice(-HISTORY_LIMIT),
      future: [],
    });
    persist(next);

    // Loggen skrivs där konfigurationen byts ut, inte i varje knapp: då kan
    // ingen ny knapp glömma bort att skriva sin rad.
    const changed = describeChange(
      config,
      next,
      (machineId) => getMachine(machineId, library)?.name ?? machineId,
    );
    if (changed) note(changed);
  };

  /** Släpper borttagna objekt ur markeringen. */
  const forget = (ids: string[]) => {
    const selectedIds = get().selectedIds.filter((s) => !ids.includes(s));
    set({
      selectedIds,
      selectedId: selectedIds[selectedIds.length - 1] ?? null,
    });
  };

  return {
    config: initial,
    layout: computeLayout(initial),
    library: BUILTIN_LIBRARY,
    libraryLoaded: false,
    past: [],
    future: [],

    screen: "onboarding",
    view: "2d",
    tool: "select",
    zoneKind: "truck",
    objectKind: "pillar",
    selectedIds: [],
    selectedId: null,
    showFlow: true,
    underlay: null,
    /*
     * Högerpanelen är öppen från början: den visar ytan man arbetar med, och
     * det är där man ser vad som ska göras. Den kan fällas in (F).
     */
    inspectorOpen: true,
    aiOpen: false,
    diagnosticsOpen: false,
    showZones: true,
    hydrated: false,
    draggingMachineId: null,
    locale: "sv",
    shareNotice: null,
    log: [],
    proposalId: null,
    submitOpen: false,
    submission: null,
    area: "site",
    // Första delen i varje steg står öppen; resten är ett klick bort.
    openSections: ["hall", "machines", "line"],
    confirmedAreas: [],

    setScreen: (screen) => set({ screen }),
    setView: (view) => set({ view }),
    setTool: (tool) => set({ tool }),
    setZoneKind: (zoneKind) => set({ zoneKind, tool: "zone" }),
    select: (id, options) =>
      // Att markera något är att vilja se det. Panelen fälls ut av sig själv
      // och kan fällas ihop igen; nästa markering öppnar den på nytt.
      set((state) => {
        if (!id) return { selectedIds: [], selectedId: null };
        if (options?.toggle) {
          const selectedIds = state.selectedIds.includes(id)
            ? state.selectedIds.filter((s) => s !== id)
            : [...state.selectedIds, id];
          return {
            selectedIds,
            selectedId: selectedIds[selectedIds.length - 1] ?? null,
            inspectorOpen: true,
          };
        }
        return { selectedIds: [id], selectedId: id, inspectorOpen: true };
      }),
    selectMany: (ids, options) =>
      set((state) => {
        const selectedIds = [
          ...new Set([...(options?.add ? state.selectedIds : []), ...ids]),
        ];
        return {
          selectedIds,
          selectedId: selectedIds[selectedIds.length - 1] ?? null,
          inspectorOpen: selectedIds.length ? true : state.inspectorOpen,
        };
      }),
    selectAll: () => get().selectMany(allIds(get().config)),
    selectLine: (instanceId) => {
      const ids = connectedLine(get().layout, instanceId);
      if (ids.length === 0) return;
      // Maskinen man pekade på blir den som inspektorn visar.
      get().selectMany([...ids.filter((i) => i !== instanceId), instanceId]);
    },
    beginGesture: () => {
      gestureBase = get().config;
    },
    endGesture: () => {
      const base = gestureBase;
      gestureBase = null;
      const { config, past, library } = get();
      if (!base || base === config) return;
      set({ past: [...past, base].slice(-HISTORY_LIMIT), future: [] });
      persist(config);
      const changed = describeChange(
        base,
        config,
        (machineId) => getMachine(machineId, library)?.name ?? machineId,
      );
      if (changed) note(changed);
    },
    moveSelection: (delta) => {
      const ids = get().selectedIds;
      if (ids.length === 0) return;
      const from = gestureBase ?? get().config;
      get().update((d) => translateIds(d, ids, delta, from));
    },
    turnSelection: (steps) => {
      const ids = get().selectedIds;
      if (ids.length === 0) return;
      const layout = get().layout;
      get().update((d) => rotateIds(d, layout, ids, steps));
    },
    removeSelection: () => {
      const ids = get().selectedIds;
      if (ids.length === 0) return;
      get().update((d) => removeIds(d, ids));
      set({ selectedIds: [], selectedId: null });
    },
    duplicateSelection: () => {
      const { selectedIds, library } = get();
      if (selectedIds.length === 0) return;
      let made: string[] = [];
      get().update((d) => {
        made = duplicateIds(
          d,
          selectedIds,
          { x: 1000, y: 1000 },
          (machineId) => !!getMachine(machineId, library)?.aux,
        );
        // Samma tak som schemat: en kopia får inte göra underlaget ogiltigt.
        d.line = d.line.slice(0, 40);
        d.drawn = d.drawn.slice(0, MAX_DRAWN);
      });
      const kept = existing(get().config, made);
      if (kept.length) get().selectMany(kept);
    },
    toggleFlow: () => set((s) => ({ showFlow: !s.showFlow })),
    setUnderlay: (patch) => {
      const current = get().underlay;
      const underlay =
        patch === null
          ? null
          : current
            ? { ...current, ...patch }
            : patch.src
              ? ({
                  name: "",
                  x: 0,
                  y: 0,
                  widthMm: get().config.hall.lengthMm,
                  aspect: 1,
                  opacity: 0.5,
                  ...patch,
                } as Underlay)
              : null;
      set({ underlay });
      persistUnderlay(underlay);
    },
    setObjectKind: (objectKind) => set({ objectKind, tool: "object" }),
    toggleInspector: () => set((s) => ({ inspectorOpen: !s.inspectorOpen })),
    toggleAi: (open) => set((s) => ({ aiOpen: open ?? !s.aiOpen })),
    toggleDiagnostics: (open) =>
      set((s) => ({ diagnosticsOpen: open ?? !s.diagnosticsOpen })),
    toggleZones: () => set((s) => ({ showZones: !s.showZones })),
    setArea: (area) =>
      set({ area, selectedId: null, selectedIds: [], inspectorOpen: true }),
    toggleSection: (id) =>
      set((state) => ({
        openSections: state.openSections.includes(id)
          ? state.openSections.filter((s) => s !== id)
          : [...state.openSections, id],
      })),
    confirmArea: (area) => {
      const confirmedAreas = [...new Set([...get().confirmedAreas, area])];
      set({ confirmedAreas });
      persistAreas(confirmedAreas);
      // Bekräftad kapacitet följer med konfigurationen: först då jämför
      // regelverket maskinernas kapacitet mot målet (R-301).
      if (area === "product" && !get().config.product.confirmed)
        get().update((d) => {
          d.product.confirmed = true;
        });
    },

    setDraggingMachine: (draggingMachineId) => set({ draggingMachineId }),

    setLocale: (locale) => {
      set({ locale });
      /*
       * Diagnostiken är redan uträknad, med texterna inbakade. Den räknas om
       * nu — annars står de gamla felen kvar på gammalt språk tills någon
       * råkar ändra något i anläggningen.
       */
      const { config } = get();
      const library = makeLibrary(localizeMachines(sourceMachines, locale));
      set({
        library,
        layout: computeLayout(config, library, (key, vars) =>
          translate(locale, key, vars),
        ),
      });
      if (typeof document !== "undefined")
        document.documentElement.lang = locale;
      try {
        window.localStorage.setItem(LOCALE_KEY, locale);
      } catch {
        // Privat läge: språket gäller sessionen ut, och det får duga.
      }
    },

    note: (kind, text, detail) => note(logEntry(kind, text, detail)),
    setProposalId: (proposalId) => set({ proposalId }),
    setSubmitOpen: (submitOpen) => set({ submitOpen }),
    recordSubmission: (reference) =>
      set((state) => ({
        submission: {
          reference,
          at: new Date().toISOString(),
          version: (state.submission?.version ?? 0) + 1,
        },
      })),
    setLog: (entries) => {
      const log = entries.slice(-LOG_LIMIT);
      set({ log });
      persistLog(log);
    },
    clearLog: () => {
      set({ log: [] });
      persistLog([]);
    },

    setLibrary: (machines) => {
      /*
       * Biblioteket hålls på kundens språk: maskinernas namn och beskrivningar
       * byts mot admins översättningar innan något annat ser dem. Då följer
       * katalogen, ritningen, inspektorn, regelverkets texter och offerten med
       * av sig själva. Källan sparas för att kunna byta språk igen.
       */
      sourceMachines = machines;
      const library = makeLibrary(localizeMachines(machines, get().locale));
      let config = get().config;
      if (isPristine(config)) {
        config = templateConfig("strolinje", library, t());
        pristineConfig = config;
      }
      set({
        library,
        config,
        libraryLoaded: true,
        layout: computeLayout(config, library, t()),
      });
    },

    load: (config, options) => {
      const next = clone(config);
      if (options?.resetHistory) {
        set({
          config: next,
          layout: computeLayout(next, get().library, t()),
          past: [],
          future: [],
          selectedId: null,
          selectedIds: [],
          // Ett annat projekt är inte inskickat bara för att det förra var det.
          submission: null,
          submitOpen: false,
        });
        persist(next);
        /*
         * Ett nytt projekt — en mall, en delningslänk, en offert — börjar om
         * med bockarna. Förut låg de kvar per webbläsare, och ett nytt projekt
         * visade ytor som klara som ingen ens hade öppnat.
         */
        if (!options.keepProgress) {
          set({ confirmedAreas: [], area: "site" });
          persistAreas([]);
        }
        if (options.note) note(logEntry("start", options.note));
      } else {
        commit(next);
        if (options?.note) note(logEntry("proposal", options.note));
      }
    },

    update: (recipe) => {
      const next = clone(get().config);
      recipe(next);
      commit(next);
    },

    addMachine: (machineId, options) => {
      const machine = getMachine(machineId, get().library);
      if (!machine) return;
      // Hjälpobjekt är unika: en linje har en pulpet och ett ströfacksmagasin.
      if (
        machine.aux &&
        get().config.line.some((i) => i.machineId === machineId)
      ) {
        const existing = get().config.line.find(
          (i) => i.machineId === machineId,
        )!;
        get().select(existing.instanceId);
        return;
      }
      // Utförandet skrivs in vid tillägget i stället för att lämnas tomt:
      // ändrar admin ordningen på utförandena ska en sparad konfiguration
      // inte tyst byta maskin.
      const item = lineItem(machineId);
      if (machine.variants?.length) item.variantId = machine.variants[0].id;
      /*
       * En maskin vars längd följer paketet får rätt längd direkt: det
       * kortaste utförande som rymmer paketet, eller en steglös längd. Det är
       * därför paketet anges före maskinerna.
       */
      const fitted = fitToPackage(machine, get().config.product);
      if (fitted?.variantId) item.variantId = fitted.variantId;
      if (fitted?.lengthMm) item.lengthMm = fitted.lengthMm;

      /*
       * Var maskinen hamnar: på ledig yta till höger om det som redan står.
       * Inte för att det är rätt plats, utan för att den ska synas och gå
       * att dra dit den ska. Placeringen är kundens.
       */
      const { config, layout } = get();
      const storlek = {
        l: machine.footprint.lengthMm,
        w: machine.footprint.widthMm,
      };
      item.pos = options?.pos
        ? {
            // Maskinens mitt i punkten: det är mitten man siktar med.
            x: Math.round(options.pos.x - storlek.l / 2),
            y: Math.round(options.pos.y - storlek.w / 2),
          }
        : freeSpot(
            layout.placements.map(claimedBox),
            storlek,
            defaultStartPoint(config),
            config.hall,
          );

      const anchorPlacement = options?.beside
        ? layout.placements.find((p) => p.instanceId === options.beside)
        : undefined;
      if (anchorPlacement && !options?.pos)
        item.pos = besideAnchor(
          anchorPlacement.bbox,
          storlek,
          layout.placements.map(claimedBox),
          config.hall,
        );

      /*
       * Delmaskinerna följer med: truckströläggaren får sitt magasin direkt,
       * intill sig, i stället för en anmärkning om att det saknas.
       */
      const present = new Set(config.line.map((i) => i.machineId));
      const taken = layout.placements.map(claimedBox);
      const anchorBox = { x: item.pos.x, y: item.pos.y, ...storlek };
      taken.push(anchorBox);
      const companions: LineItem[] = [];
      for (const req of machine.requires ?? []) {
        if (present.has(req)) continue;
        const sub = getMachine(req, get().library);
        if (!sub) continue;
        present.add(req);
        const subItem = lineItem(req);
        if (sub.variants?.length) subItem.variantId = sub.variants[0].id;
        const size = { l: sub.footprint.lengthMm, w: sub.footprint.widthMm };
        subItem.pos = besideAnchor(anchorBox, size, taken, config.hall);
        taken.push({ ...subItem.pos, ...size });
        companions.push(subItem);
      }

      get().update((d) => {
        const index = options?.atIndex ?? config.line.length;
        d.line.splice(Math.max(0, Math.min(d.line.length, index)), 0, item);
        d.line.push(...companions);
      });
      get().select(item.instanceId);
    },

    removeItem: (instanceId) => {
      get().update((d) => {
        d.line = d.line.filter((i) => i.instanceId !== instanceId);
      });
      forget([instanceId]);
    },

    moveItem: (instanceId, toIndex) =>
      get().update((d) => {
        const from = d.line.findIndex((i) => i.instanceId === instanceId);
        if (from < 0) return;
        const [item] = d.line.splice(from, 1);
        d.line.splice(Math.max(0, Math.min(d.line.length, toIndex)), 0, item);
      }),

    setVariant: (instanceId, variantId) =>
      get().update((d) => {
        const item = d.line.find((i) => i.instanceId === instanceId);
        if (!item) return;
        item.variantId = variantId;
        // Ett utförande har sin längd: kundens egen längd släpps.
        delete item.lengthMm;
      }),

    moveMachine: (instanceId, pos) =>
      get().update((d) => {
        const item = d.line.find((i) => i.instanceId === instanceId);
        if (item) item.pos = { x: Math.round(pos.x), y: Math.round(pos.y) };
      }),

    turnMachine: (instanceId, steps) =>
      get().update((d) => {
        const item = d.line.find((i) => i.instanceId === instanceId);
        if (!item) return;
        // Fyra lägen runt varvet, alltid 0/90/180/270 oavsett hur många steg.
        const varv = ((((item.rotation ?? 0) / 90 + steps) % 4) + 4) % 4;
        item.rotation = (varv * 90) as Rotation;
      }),

    mirrorMachine: (instanceId) =>
      get().update((d) => {
        const item = d.line.find((i) => i.instanceId === instanceId);
        if (item) item.mirrored = !item.mirrored;
      }),

    setLength: (instanceId, lengthMm) =>
      get().update((d) => {
        const item = d.line.find((i) => i.instanceId === instanceId);
        if (item) item.lengthMm = Math.round(lengthMm);
      }),

    fitMachineToPackage: (instanceId) => {
      const { config, library } = get();
      const item = config.line.find((i) => i.instanceId === instanceId);
      const machine = item ? getMachine(item.machineId, library) : undefined;
      if (!item || !machine) return;
      const fitted = fitToPackage(machine, config.product);
      if (!fitted) return;
      get().update((d) => {
        const target = d.line.find((i) => i.instanceId === instanceId);
        if (!target) return;
        if (fitted.variantId) target.variantId = fitted.variantId;
        if (fitted.lengthMm) target.lengthMm = fitted.lengthMm;
      });
    },

    setNote: (instanceId, note) =>
      get().update((d) => {
        const item = d.line.find((i) => i.instanceId === instanceId);
        if (!item) return;
        const rensad = note.trim();
        if (rensad) item.note = rensad.slice(0, 1000);
        else delete item.note;
      }),

    setParameter: (instanceId, parameterId, value) =>
      get().update((d) => {
        const item = d.line.find((i) => i.instanceId === instanceId);
        if (!item) return;
        item.parameters = { ...(item.parameters ?? {}), [parameterId]: value };
      }),

    toggleOption: (instanceId, optionId) =>
      get().update((d) => {
        const item = d.line.find((i) => i.instanceId === instanceId);
        if (!item) return;
        item.selectedOptions = item.selectedOptions.includes(optionId)
          ? item.selectedOptions.filter((o) => o !== optionId)
          : [...item.selectedOptions, optionId];
      }),

    nudge: (instanceId, delta) =>
      get().update((d) => {
        const item = d.line.find((i) => i.instanceId === instanceId);
        if (!item?.pos) return;
        item.pos = {
          x: Math.round(item.pos.x + delta.x),
          y: Math.round(item.pos.y + delta.y),
        };
      }),

    addDrawn: (obj) => {
      get().update((d) => {
        d.drawn.push(obj);
      });
      get().select(obj.id);
    },

    /*
     * Byter sort på en ritad zon.
     *
     * Namnet följer med om kunden inte skrivit något eget: en truckzon som
     * blir en lageryta och fortfarande heter "Truckzon 1" vore en fälla i
     * både planen och offerten. Har kunden döpt den heter den vad den heter.
     */
    setDrawnZone: (id, zone, label) =>
      get().update((d) => {
        const object = d.drawn.find((o) => o.id === id);
        if (!object || object.kind !== "zone") return;
        const auto = new RegExp(
          `^(${Object.values(ZONE_LABEL_SV).join("|")})\\s+\\d+$`,
          "i",
        ).test(object.name.trim());
        object.zone = zone;
        if (auto || !object.name.trim()) {
          const n =
            d.drawn.filter(
              (o) =>
                o.kind === "zone" &&
                (o.zone ?? "other") === zone &&
                o.id !== id,
            ).length + 1;
          object.name = `${label ?? ZONE_LABEL_SV[zone]} ${n}`;
        }
      }),

    updateDrawn: (id, patch) =>
      get().update((d) => {
        const object = d.drawn.find((o) => o.id === id);
        if (object) Object.assign(object, patch);
      }),

    turnDrawn: (id) =>
      get().update((d) => {
        const obj = d.drawn.find((o) => o.id === id);
        if (!obj) return;
        /*
         * Ett ritat objekt är en axelparallell låda utan egen vinkel — så
         * räknar geometrin och reglerna med den. Att vrida den är därför att
         * byta längd mot bredd kring mitten, inte att luta den: en truckgata
         * som ligger längs hallen kommer att ligga tvärs, och ligger kvar
         * där den låg.
         */
        const cx = obj.x + obj.l / 2;
        const cy = obj.y + obj.w / 2;
        obj.x = Math.round(cx - obj.w / 2);
        obj.y = Math.round(cy - obj.l / 2);
        const l = obj.l;
        obj.l = obj.w;
        obj.w = l;
        // Ett avskuret hörn följer med runt: den vinklade väggen vrids.
        if (obj.cut) obj.cut = turnCut(obj.cut, 1);
      }),

    addDimension: (dimension) => {
      get().update((d) => {
        d.dimensions = [...(d.dimensions ?? []), dimension];
      });
      get().select(dimension.id);
    },

    updateDimension: (id, patch) =>
      get().update((d) => {
        const dimension = d.dimensions?.find((m) => m.id === id);
        if (dimension) Object.assign(dimension, patch);
      }),

    removeDimension: (id) => {
      get().update((d) => {
        d.dimensions = (d.dimensions ?? []).filter((m) => m.id !== id);
      });
      forget([id]);
    },

    removeDrawn: (id) => {
      get().update((d) => {
        d.drawn = d.drawn.filter((o) => o.id !== id);
      });
      forget([id]);
    },

    clearDrawn: () =>
      get().update((d) => {
        d.drawn = [];
      }),

    applyPatch: (patch) => {
      switch (patch.kind) {
        case "addMachine": {
          // En delmaskin som saknas läggs bredvid maskinen som kräver den.
          const needs = get().layout.placements.find((p) =>
            p.machine.requires?.includes(patch.machineId),
          );
          get().addMachine(patch.machineId, { beside: needs?.instanceId });
          break;
        }
        case "removeMachine":
          get().removeItem(patch.instanceId);
          break;
        case "setParameter":
          get().setParameter(patch.instanceId, patch.parameterId, patch.value);
          break;
      }
    },

    undo: () => {
      gestureBase = null;
      const { past, config, future } = get();
      if (past.length === 0) return;
      const previous = past[past.length - 1];
      set({
        config: previous,
        layout: computeLayout(previous, get().library, t()),
        past: past.slice(0, -1),
        future: [config, ...future].slice(0, HISTORY_LIMIT),
      });
      persist(previous);
    },

    redo: () => {
      const { future, config, past } = get();
      if (future.length === 0) return;
      const next = future[0];
      set({
        config: next,
        layout: computeLayout(next, get().library, t()),
        past: [...past, config].slice(-HISTORY_LIMIT),
        future: future.slice(1),
      });
      persist(next);
    },

    hydrate: () => {
      if (get().hydrated) return;
      set({ hydrated: true });
      if (typeof window === "undefined") return;

      // Loggen läses först: det som hände före omladdningen hände ändå.
      set({ log: readLog() });
      try {
        const raw = window.localStorage.getItem(UNDERLAY_KEY);
        const parsed = raw ? (JSON.parse(raw) as Underlay) : null;
        if (parsed?.src?.startsWith("data:image/")) set({ underlay: parsed });
      } catch {
        /* utan underlag ritar man som förut */
      }
      try {
        const saved = JSON.parse(
          window.localStorage.getItem(AREAS_KEY) ?? "[]",
        );
        if (Array.isArray(saved)) {
          /*
           * Bockar sparade när det fanns nio ytor pekar på ytor som nu är
           * delar av ett steg. De mappas till sitt steg, och lokalen räknas
           * som bekräftad bara om kunden bockat av hela den gamla gruppen —
           * en bock på "Väggar och portar" säger inget om hallens mått.
           */
          const migrated = saved
            .map((a: unknown) =>
              typeof a === "string" ? migrateArea(a) : null,
            )
            .filter((a: Area | null): a is Area => a !== null);
          const siteOld = ["hall", "walls", "zones", "truck"];
          const keep = migrated.filter(
            (a: Area) =>
              a !== "site" || siteOld.every((o) => saved.includes(o)),
          );
          set({ confirmedAreas: [...new Set(keep)] });
        }
      } catch {
        /* utan lagring börjar bockarna om — konfigurationen är orörd */
      }

      /*
       * Språket: kundens val om hon gjort ett, annars det webbläsaren ber om.
       * En tysk besökare ska inte behöva leta upp växlaren för att förstå
       * första sidan.
       */
      let locale: Locale = "sv";
      try {
        const sparat = window.localStorage.getItem(LOCALE_KEY);
        locale = isLocale(sparat)
          ? sparat
          : preferredLocale(navigator.languages ?? []);
      } catch {
        locale = preferredLocale(navigator.languages ?? []);
      }
      set({
        locale,
        library: makeLibrary(localizeMachines(sourceMachines, locale)),
      });
      document.documentElement.lang = locale;

      const params = new URLSearchParams(window.location.search);

      /*
       * En offert öppnad från adminvyn. Den läses från servern med sitt id, så
       * att rabatt och historik följer med — och så att den som sparar skriver
       * tillbaka till samma rad i stället för att lägga en kopia bredvid.
       */
      const quoteId = params.get("offert");
      if (quoteId) {
        fetch(`/api/admin/proposals?id=${encodeURIComponent(quoteId)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            const proposal = data?.proposal;
            if (!proposal) return;
            get().load(proposal.config as Configuration, {
              resetHistory: true,
              note: `Öppnade offerten "${proposal.name}" från adminvyn`,
            });
            if (Array.isArray(proposal.log)) get().setLog(proposal.log);
            set({ proposalId: proposal.id, screen: "configurator" });
          })
          .catch(() => {
            // Utan svar står utkastet kvar; ingen tyst standardkonfiguration.
          });
        window.history.replaceState(null, "", window.location.pathname);
        return;
      }

      const shared = params.get("c");
      if (shared) {
        // Delningslänken importeras lazy för att hålla första bundlen liten.
        Promise.all([import("@/lib/share"), import("@/lib/quote")]).then(
          ([{ decodeConfig }, { quoteReference }]) =>
            decodeConfig(shared).then((result) => {
              if (!result.ok) {
                // Tyst standardkonfiguration vore det värsta svaret: den som
                // klickade skulle tro att hen ser avsändarens anläggning.
                set({
                  shareNotice: { kind: result.reason },
                  screen: "configurator",
                });
                return;
              }

              const previous = readLocalDraft();
              if (previous) {
                try {
                  window.localStorage.setItem(
                    RESCUE_KEY,
                    JSON.stringify(previous),
                  );
                } catch {
                  // Utan plats för räddningskopian erbjuds den inte heller.
                }
              }

              get().load(result.config, {
                resetHistory: true,
                note: `Öppnade en delad konfiguration (${quoteReference(result.config)})`,
              });
              set({
                screen: "configurator",
                shareNotice: {
                  kind: "loaded",
                  reference: quoteReference(result.config),
                  hadLocalDraft: !!previous,
                },
              });
            }),
        );
        // Adressraden städas direkt: en reload ska visa det man håller på med
        // nu, inte importera den delade konfigurationen en gång till över det.
        const clean = window.location.pathname + window.location.hash;
        window.history.replaceState(null, "", clean);
        return;
      }

      const saved = readLocalDraft();
      if (saved) get().load(saved, { resetHistory: true, keepProgress: true });
    },

    dismissShareNotice: () => set({ shareNotice: null }),

    newProject: (next, note) => {
      const previous = get().config;
      const worth =
        !isPristine(previous) &&
        (previous.line.length > 0 || previous.drawn.length > 0);
      if (worth && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(RESCUE_KEY, JSON.stringify(previous));
        } catch {
          // Utan plats för räddningskopian erbjuds den inte heller.
        }
      }
      get().load(next, { resetHistory: true, note });
      set({
        shareNotice: worth
          ? { kind: "newProject", previousName: previous.projectName }
          : null,
      });
    },

    restorePreviousDraft: () => {
      if (typeof window === "undefined") return false;
      let previous: Configuration | null = null;
      try {
        const raw = window.localStorage.getItem(RESCUE_KEY);
        previous = raw ? (JSON.parse(raw) as Configuration) : null;
      } catch {
        previous = null;
      }
      if (previous?.version !== 1) return false;
      get().load(previous, { resetHistory: true });
      set({ shareNotice: null });
      return true;
    },
  };
});
