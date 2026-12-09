/**
 * Studiorenderingar av maskinerna, från scripts/render-studio.
 *
 * Bilderna ligger i public/bilder/rendering/<maskin-id>.jpg, alla tagna med
 * samma ljus, bakgrund och kamera. Listan är skriven för hand i stället för
 * att läsas från disken: den används i webbläsaren, och en maskin som saknar
 * modell ska falla tillbaka på sin ritade miniatyr i stället för en trasig
 * bild. Lägg till ett id här när en ny rendering checkas in.
 */
export const RENDERED_MACHINES: ReadonlySet<string> = new Set([
  "bandomforing",
  "bandomforing-spjut",
  "emballageutlaggare",
  "kedjekanal-hojsank",
  "kedjekanal-hojsank-sidvis",
  "kedjetransportor",
  "lattpress",
  "lyft",
  "manoverpulpet",
  "maskin-18",
  "paketlyft-fast",
  "paketpress-hydraulisk",
  "rullbana",
  "rullbana-underslag",
  "sidoskyddslaggare",
  "strofacksmagasin",
  "tsl-multi",
  "x-elevator",
]);

/** Sökvägen till maskinens rendering, eller null om den saknas. */
export function renderUrl(machineId: string): string | null {
  return RENDERED_MACHINES.has(machineId) ? `/bilder/rendering/${machineId}.jpg` : null;
}
