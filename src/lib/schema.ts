import { MAX_DRAWN } from "./drawing";
import { z } from "zod";
import { migrateDrawn } from "./zones";
import { MAX_DIMENSIONS } from "./dimensions";
import { HALL_LIMITS, PRODUCT_LIMITS } from "./limits";

const bounded = ([min, max]: readonly [number, number]) =>
  z.number().int().min(min).max(max);

/** Serverns validering av inkommande konfiguration. Klienten är aldrig betrodd. */

const vec2 = z.object({ x: z.number().finite(), y: z.number().finite() });

export const lineItemSchema = z.object({
  instanceId: z.string().min(1).max(64),
  machineId: z.string().min(1).max(64),
  variantId: z.string().max(64).optional(),
  /*
   * Positionen är valfri: en konfiguration sparad före fri placering har
   * ingen, och får då en plats på ledig yta när layouten räknas ut. Gamla
   * fält (portval, grenar, matarlinjer) faller bort av sig själva — zod
   * släpper igenom okända nycklar utan att ta med dem vidare.
   */
  pos: vec2.optional(),
  rotation: z
    .union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)])
    .optional(),
  mirrored: z.boolean().optional(),
  lengthMm: z.number().int().min(100).max(60000).optional(),
  selectedOptions: z.array(z.string().max(64)).max(12),
  parameters: z
    .record(
      z.string().max(64),
      z.union([z.string().max(200), z.number().finite(), z.boolean()]),
    )
    .optional(),
  note: z.string().max(1000).optional(),
});

/*
 * Ritade objekt, med de gamla typerna kvar i ingången.
 *
 * `truck` och `nogo` var egna objekttyper innan zonerna blev en katalog, och
 * de finns kvar i delningslänkar och i sparade offerter. Schemat släpper in
 * dem och låter migreringen göra dem till zoner, så att ett underlag sparat
 * i våras fortfarande öppnas — och så att resten av koden bara möter zoner.
 */
export const drawnSchema = z
  .object({
    id: z.string().min(1).max(64),
    kind: z.enum(["wall", "door", "zone", "object", "truck", "nogo"]),
    zone: z.string().max(32).optional(),
    object: z.string().max(32).optional(),
    cut: z.enum(["nw", "ne", "se", "sw"]).optional(),
    name: z.string().max(120),
    x: z.number().finite(),
    y: z.number().finite(),
    l: z.number().finite().nonnegative(),
    w: z.number().finite().nonnegative(),
    h: z.number().finite().nonnegative(),
  })
  .transform(migrateDrawn);

/*
 * Gamla underlag bar ett `flow`-objekt: startpunkt, truckens hämtsida och
 * markeringar. Funktionen finns inte längre, och nyckeln nämns inte här —
 * zod släpper okända nycklar utan att ta med dem vidare, så en autosparad
 * konfiguration eller en delningslänk från före borttagningen öppnar som
 * vanligt, bara utan flödet.
 */
export const configurationSchema = z.object({
  version: z.literal(1),
  projectName: z.string().min(1).max(120),
  // Rena underlagsuppgifter. Valfria, och validerade som allt annat som kan
  // komma in via en delningslänk.
  customer: z
    .object({
      company: z.string().max(120).optional(),
      contact: z.string().max(120).optional(),
      reference: z.string().max(60).optional(),
      site: z.string().max(120).optional(),
    })
    .optional(),
  hall: z.object({
    lengthMm: bounded(HALL_LIMITS.lengthMm),
    widthMm: bounded(HALL_LIMITS.widthMm),
    clearHeightMm: bounded(HALL_LIMITS.clearHeightMm),
    shape: z
      .object({
        kind: z.enum(["rect", "L", "U", "T", "chamfer"]),
        turn: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
        aMm: z.number().int().min(0).max(HALL_LIMITS.lengthMm[1]),
        bMm: z.number().int().min(0).max(HALL_LIMITS.widthMm[1]),
      })
      .optional(),
  }),
  product: z
    .object({
      packageLengthMm: bounded(PRODUCT_LIMITS.packageLengthMm),
      packageWidthMinMm: bounded(PRODUCT_LIMITS.packageWidthMinMm),
      packageWidthMaxMm: bounded(PRODUCT_LIMITS.packageWidthMaxMm),
      packageHeightMm: bounded(PRODUCT_LIMITS.packageHeightMm),
      packageWeightKg: bounded(PRODUCT_LIMITS.packageWeightKg),
      targetPackagesPerHour: bounded(PRODUCT_LIMITS.targetPackagesPerHour),
      confirmed: z.boolean().optional(),
    })
    .refine((p) => p.packageWidthMinMm <= p.packageWidthMaxMm, {
      message: "Minsta virkesbredd får inte överstiga den största.",
      path: ["packageWidthMinMm"],
    }),
  line: z.array(lineItemSchema).max(40),
  drawn: z.array(drawnSchema).max(MAX_DRAWN),
  dimensions: z
    .array(
      z.object({
        id: z.string().min(1).max(64),
        from: vec2,
        to: vec2,
        note: z.string().max(200).optional(),
      }),
    )
    .max(MAX_DIMENSIONS)
    .optional(),
});

export type ValidatedConfiguration = z.infer<typeof configurationSchema>;
