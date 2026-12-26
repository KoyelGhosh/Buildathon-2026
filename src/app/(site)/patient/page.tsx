import { getConfig } from "@/lib/config/load";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getDoctorsForPicker } from "@/lib/repositories/doctors";
import { getPatientProfile, recallBriefing } from "@/lib/memory";
import { requirePatient } from "@/lib/session";
import { PatientProfileForm } from "@/components/patient/PatientProfileForm";
import { PatientVisitsList } from "@/components/patient/PatientVisitsList";
import { PatientAllergiesCard } from "@/components/patient/PatientAllergiesCard";
import { PatientTestsCard } from "@/components/patient/PatientTestsCard";
import { EraseHistoryButton } from "@/components/patient/EraseHistoryButton";
import { MemoryExportButton } from "@/components/patient/MemoryExportButton";
import { MemoryProfileCard } from "@/components/patients/MemoryProfileCard";
import { MedicationTable } from "@/components/patients/MedicationTable";
import { PatientTimelineCard } from "@/components/patients/PatientTimelineCard";
import { VisitForm } from "@/components/visits/VisitForm";
import { AlertBox, Badge, Card, EmptyState, PageHeader } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

// The signed-in patient's own portal. There is no route parameter: the row
// always comes from the session email, so a patient can never open another
// patient's page. Patients enter and edit their entire clinical record here.
export default async function PatientProfilePage() {
  const patient = await requirePatient();
  const config = getConfig();
  const copy = config.pages.patientPortal.profile;
  const clinical = config.pages.patientPortal.clinical;
  const [records, doctors] = await Promise.all([
    getRecordSet(patient.id),
    getDoctorsForPicker()
  ]);
  const [memoryProfile, briefing] = await Promise.all([
    getPatientProfile(patient.id, patient.name, records),
    recallBriefing(patient.id, "")
  ]);

  return (
    <>
      <PageHeader
        badge={copy.badge}
        title={copy.titleBefore}
        emphasis={copy.titleEmphasis}
        subtitle={copy.subtitle}
        actions={<Badge variant="primary">{patient.id}</Badge>}
      />
      <PatientProfileForm
        patient={patient}
        copy={copy}
        errors={config.common.errors}
      />

      <section className="stack" aria-labelledby="clinical-heading">
        <div className="section-heading" style={{ marginTop: "1.5rem" }}>
          <span className="section-kicker">{clinical.badge}</span>
          <h2 id="clinical-heading" className="section-title">
            {config.pages.newVisit.formTitle}
          </h2>
        </div>
        <VisitForm
          doctors={doctors.map((doctor) => ({
            id: doctor.id,
            name: doctor.name,
            department: doctor.department
          }))}
          copy={config.pages.newVisit}
          common={config.common}
          features={config.features}
        />
        <PatientVisitsList
          visits={records.visits}
          doctors={doctors.map((doctor) => ({
            id: doctor.id,
            name: doctor.name,
            department: doctor.department
          }))}
          copy={clinical.visits}
          common={config.common}
          savedToast={clinical.savedToast}
          deletedToast={clinical.deletedToast}
        />
        <Card hover>
          <div className="card-header">
            <h2 className="card-title">{config.pages.patientDetail.medicationsTitle}</h2>
            <p className="card-desc">{config.pages.patientDetail.medicationsDescription}</p>
          </div>
          <MedicationTable
            medicines={records.medicines}
            copy={clinical.medicines}
            common={config.common}
            deletedToast={clinical.deletedToast}
          />
        </Card>
        <PatientAllergiesCard
          allergies={records.allergies}
          copy={clinical.allergies}
          common={config.common}
          savedToast={clinical.savedToast}
          deletedToast={clinical.deletedToast}
        />
        <PatientTestsCard
          tests={records.tests}
          visits={records.visits}
          copy={clinical.tests}
          common={config.common}
          savedToast={clinical.savedToast}
          deletedToast={clinical.deletedToast}
        />
        <EraseHistoryButton copy={clinical} common={config.common} />
      </section>

      <MemoryProfileCard
        profile={memoryProfile}
        copy={config.common.memoryProfile}
        status={config.common.status}
        subject={patient.name}
      />
      <Card hover>
        <div className="card-header">
          <h2 className="card-title">{copy.followUpsTitle}</h2>
          <p className="card-desc">{copy.followUpsDescription}</p>
        </div>
        <div className="card-body">
          {briefing.provider === "unavailable" ? (
            <AlertBox variant="neutral">{copy.followUpsUnavailable}</AlertBox>
          ) : briefing.intentions.length === 0 ? (
            <EmptyState>{copy.followUpsEmpty}</EmptyState>
          ) : (
            <ul className="follow-up-list">
              {briefing.intentions.map((item, index) => (
                <li key={`${item.text}-${index}`} className="follow-up-item">
                  <span>{item.text}</span>
                  {item.meta ? <Badge>{item.meta}</Badge> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
      <PatientTimelineCard records={records} copy={config.common.timeline} />
      <Card hover>
        <div className="card-header">
          <h2 className="card-title">{copy.memoryExportTitle}</h2>
          <p className="card-desc">{copy.memoryExportDescription}</p>
        </div>
        <div className="card-body">
          <MemoryExportButton
            patientId={patient.id}
            copy={copy}
            errors={config.common.errors}
          />
        </div>
      </Card>
      <AlertBox variant="neutral">{copy.recordsNote}</AlertBox>
    </>
  );
}
