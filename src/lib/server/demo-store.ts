import "server-only";
import { getDemoData } from "@/lib/config/load";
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
  const demo = getDemoData();
  return structuredClone({
    consents: demo.consents,
    visits: demo.visits,
    medicines: demo.medicines,
    allergies: demo.allergies,
    tests: demo.tests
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
