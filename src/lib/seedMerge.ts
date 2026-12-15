import type { LibraryDocument } from "@/lib/machineSchema";

/**
 * Grundmaskinerna i `data/library.json` ska finnas efter varje deploy, även
 * när databasen har ett sparat bibliotek som är äldre än filen.
 *
 * Databasen vinner för allt admin har ändrat. Det enda som läggs till är det
 * databasen saknar helt:
 *   - maskiner vars id inte finns i databasen, med sin prisrad,
 *   - en modell till en maskin som saknar modell i databasen men har en i
 *     utgångsläget — då följer CAD-måtten, portarna och zonerna med, eftersom
 *     de hör ihop med modellen.
 */
/**
 * Portar som var fel i utgångsläget och har rättats där. En databas som
 * fortfarande bär exakt de gamla portarna får de rättade — har admin ändrat
 * dem står admins version kvar.
 *
 * Paketlyftarna hade flödet längs gafflarna, från gaffelspetsarna rakt in i
 * stativet. Paketet ligger tvärs över gafflarna och går längs stativet.
 */
const CORRECTED_PORTS: Record<string, { in: [number, number]; out: [number, number]; dir: string }> = {
  "paketlyft-fast": { in: [0, 1825], out: [2584, 1825], dir: "x+" },
  lyft: { in: [0, 500], out: [889, 500], dir: "x+" },
};

function hasOldPorts(machine: LibraryDocument["machines"][number]): boolean {
  const old = CORRECTED_PORTS[machine.id];
  if (!old || machine.ports.length !== 2) return false;
  const at = (role: string) => machine.ports.find((p) => p.role === role);
  const a = at("in");
  const b = at("out");
  return Boolean(
    a && b &&
      a.dir === old.dir && b.dir === old.dir &&
      a.pos.x === old.in[0] && a.pos.y === old.in[1] &&
      b.pos.x === old.out[0] && b.pos.y === old.out[1],
  );
}

export function mergeSeedInto(
  stored: LibraryDocument,
  seed: LibraryDocument,
): { document: LibraryDocument; changed: boolean } {
  const machines = stored.machines.map((m) => ({ ...m }));
  const entries = { ...stored.priceBook.entries };
  const byId = new Map(machines.map((m, i) => [m.id, i]));
  let changed = false;

  for (const seedMachine of seed.machines) {
    const index = byId.get(seedMachine.id);
    if (index === undefined) {
      if (machines.length >= 200) break;
      machines.push(JSON.parse(JSON.stringify(seedMachine)));
      changed = true;
    } else if (!machines[index].model && seedMachine.model) {
      machines[index] = {
        ...machines[index],
        model: { ...seedMachine.model },
        footprint: { ...seedMachine.footprint },
        ports: JSON.parse(JSON.stringify(seedMachine.ports)),
        zones: JSON.parse(JSON.stringify(seedMachine.zones)),
      };
      changed = true;
    }
    const fixAt = byId.get(seedMachine.id);
    if (fixAt !== undefined && hasOldPorts(machines[fixAt]) && !hasOldPorts(seedMachine)) {
      machines[fixAt] = {
        ...machines[fixAt],
        ports: JSON.parse(JSON.stringify(seedMachine.ports)),
      };
      changed = true;
    }
    /*
     * Längden ur paketet är ett nytt fält. En maskin sparad innan det fanns
     * får repots regel; har admin tagit ställning — också genom att slå av
     * regeln, som sparas som null — står det kvar.
     */
    const at = byId.get(seedMachine.id);
    if (
      at !== undefined &&
      seedMachine.lengthFromPackage &&
      !("lengthFromPackage" in machines[at])
    ) {
      machines[at] = {
        ...machines[at],
        lengthFromPackage: { ...seedMachine.lengthFromPackage },
      };
      changed = true;
    }
        if (!(seedMachine.id in entries) && seedMachine.id in seed.priceBook.entries) {
      entries[seedMachine.id] = JSON.parse(
        JSON.stringify(seed.priceBook.entries[seedMachine.id]),
      );
      changed = true;
    }
  }

  if (!changed) return { document: stored, changed };
  return {
    document: { ...stored, machines, priceBook: { ...stored.priceBook, entries } },
    changed,
  };
}
