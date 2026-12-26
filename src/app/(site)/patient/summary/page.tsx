import { getConfig } from "@/lib/config/load";
import { getRecordSet } from "@/lib/repositories/clinical";
import { buildSummaryWithMemory } from "@/lib/memory";
import { requirePatient } from "@/lib/session";
import { SummaryPanel } from "@/components/summary/SummaryPanel";
import { PageHeader } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

// The patient's own 30-second summary, built from their own records.
export default async function PatientSummaryPage() {
  const patient = await requirePatient();
  const config = getConfig();
  const copy = config.pages.patientPortal.summary;
  const records = await getRecordSet(patient.id);
  const latestVisit = records.visits[0] ?? null;
  const initial = await buildSummaryWithMemory(
    patient.id,
    records,
    latestVisit?.reason ?? config.memory.defaultCue
  );

  return (
    <>
      <PageHeader
        badge={copy.badge}
        title={copy.titleBefore}
        emphasis={copy.titleEmphasis}
        subtitle={copy.subtitle}
      />
      <SummaryPanel
        patient={{
          id: patient.id,
          name: patient.name,
          age: patient.age,
          space: patient.space
        }}
        initial={initial}
        copy={config.pages.summary}
        common={config.common}
        features={config.features}
      />
    </>
  );
}
