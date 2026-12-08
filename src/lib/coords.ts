import type { Box } from "./types";

/**
 * Koordinater som kunden ser, med nollpunkten i hallens nedre vänstra hörn.
 *
 * Internt räknar planen som en bildskärm: y växer nedåt från hallens övre
 * kant. Det är bekvämt för ritningen men inte för kunden. I fabriken räknas
 * från ett hörn uppåt och åt höger, och med nollan uppe till vänster blev
 * alla y-värden i praktiken negativa. Det som visas och skrivs in är därför
 * avståndet från nedre vänstra hörnet till objektets nedre vänstra hörn.
 *
 * Bara visningen byts; lagringen är densamma, så gamla delningslänkar och
 * sparade förslag öppnas som förut.
 */
export function displayY(box: Pick<Box, "y" | "w">, hallWidthMm: number): number {
  return hallWidthMm - (box.y + box.w);
}

/** Det inre y-värdet för ett objekt med höjden `w` vars visade y är `shown`. */
export function storedY(shown: number, w: number, hallWidthMm: number): number {
  return hallWidthMm - shown - w;
}
