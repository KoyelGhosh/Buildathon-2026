import "server-only";
import { getConfig } from "@/lib/config/load";
import type { Allergy, Consent, DiagnosticTest, Medicine, Visit } from "@/lib/config/types";

export type DemoStore = {
  consents: Consent[];
  visits: Visit[];
  medicines: Medicine[];
  allergies: Allergy[];
  tests: DiagnosticTest[];
};

type GlobalStore = typeof globalThis & { __carethreadDemoStore?: DemoStore };

function seed(): DemoStore {
  const config = getConfig();
  return structuredClone({
    consents: config.consents,
    visits: config.visits,
    medicines: config.medicines,
    allergies: config.allergies,
    tests: config.tests
  }) as DemoStore;
}

export function getStore(): DemoStore {
  const globalStore = globalThis as GlobalStore;
  if (!globalStore.__carethreadDemoStore) {
    globalStore.__carethreadDemoStore = seed();
  }
  return globalStore.__carethreadDemoStore;
}

export function resetStore(): void {
  (globalThis as GlobalStore).__carethreadDemoStore = seed();
}
