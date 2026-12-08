import type { DrawnObject } from "./types";

/**
 * Övriga objekt i hallen.
 *
 * Testarna ville kunna ställa ut truckar, personal och bänkar, och rita in
 * pelare och maskiner som redan står i lokalen. Inget av det är en INKAB-
 * maskin: det har inget pris, inga portar och kommer inte med i offerten.
 * Men det tar plats, och layouten ska gå att bedöma med det på plats.
 *
 * Objekten är ritade objekt som väggar och zoner — en låda i hallen med ett
 * namn och en höjd — med sorten i `object`. Sorten står här: vad den heter,
 * hur stor den är när den ställs ut med ett klick och om en maskin får stå
 * i den. Att lägga till en sort är en rad i listan.
 *
 *   blocking — en maskin som står här står fel (R-405). En pelare, ett
 *              pallställ och en befintlig maskin flyttar sig inte. En truck
 *              och en person är en markering av var de rör sig — de står
 *              där de står för att visa det, inte för att spärra ytan.
 */

export type ObjectId =
  | "truck"
  | "person"
  | "bench"
  | "pillar"
  | "rack"
  | "existing";

export type ObjectDefinition = {
  id: ObjectId;
  /** Nyckel i ordlistan: object.<id> och object.<id>.hint. */
  labelKey: string;
  hintKey: string;
  /** Storlek när objektet ställs ut med ett klick, mm. */
  size: { l: number; w: number; h: number };
  /** Kontur och fyllning i planen. */
  stroke: string;
  fill: string;
  /** En maskin i objektet är ett fel. */
  blocking: boolean;
};

export const OBJECTS: readonly ObjectDefinition[] = [
  {
    id: "truck",
    labelKey: "object.truck",
    hintKey: "object.truck.hint",
    // En vanlig motviktstruck med gafflar, sedd uppifrån.
    size: { l: 3600, w: 1300, h: 2300 },
    stroke: "#b45309",
    fill: "#fde68a",
    blocking: false,
  },
  {
    id: "person",
    labelKey: "object.person",
    hintKey: "object.person.hint",
    size: { l: 750, w: 750, h: 1800 },
    stroke: "#5980a6",
    fill: "#dbeafe",
    blocking: false,
  },
  {
    id: "bench",
    labelKey: "object.bench",
    hintKey: "object.bench.hint",
    size: { l: 2000, w: 800, h: 900 },
    stroke: "#52525b",
    fill: "#e4e4e7",
    blocking: true,
  },
  {
    id: "pillar",
    labelKey: "object.pillar",
    hintKey: "object.pillar.hint",
    size: { l: 500, w: 500, h: 6000 },
    stroke: "#1d1f20",
    fill: "#71717a",
    blocking: true,
  },
  {
    id: "rack",
    labelKey: "object.rack",
    hintKey: "object.rack.hint",
    size: { l: 2700, w: 1100, h: 4500 },
    stroke: "#7c2d12",
    fill: "#fed7aa",
    blocking: true,
  },
  {
    id: "existing",
    labelKey: "object.existing",
    hintKey: "object.existing.hint",
    size: { l: 4000, w: 2000, h: 2500 },
    stroke: "#1d2d3d",
    fill: "#cbd5e1",
    blocking: true,
  },
] as const;

const BY_ID = new Map<string, ObjectDefinition>(OBJECTS.map((o) => [o.id, o]));

/** Objektsorten, med "befintlig maskin" som reserv för allt okänt. */
export function objectDef(id: string | undefined): ObjectDefinition {
  return BY_ID.get(id ?? "") ?? BY_ID.get("existing")!;
}

export function isObjectId(id: string): id is ObjectId {
  return BY_ID.has(id);
}

/** Objektsorten för ett ritat objekt, eller null om det är något annat. */
export function objectOf(object: DrawnObject): ObjectDefinition | null {
  return object.kind === "object" ? objectDef(object.object) : null;
}

/** Svenska namn, för objekt som namnges utan kundens ordlista. */
export const OBJECT_LABEL_SV: Record<ObjectId, string> = {
  truck: "Truck",
  person: "Personal",
  bench: "Arbetsbänk",
  pillar: "Pelare",
  rack: "Pallställ",
  existing: "Befintlig maskin",
};
