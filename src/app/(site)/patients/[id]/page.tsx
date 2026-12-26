import Link from "next/link";
import { notFound } from "next/navigation";
import { getConfig } from "@/lib/config/load";
import { showTechNotes } from "@/lib/env";
import {
  getDoctors,
  getHospitalNames
} from "@/lib/repositories/doctors";
import { getRecordSet } from "@/lib/repositories/clinical";
import {
  getConsent,
  getPatient,
  listPatientsForHospital
} from "@/lib/repositories/patients";
import { getPatientProfile } from "@/lib/memory";
import { requireHospital } from "@/lib/session";
import { ConsentGate } from "@/components/patients/ConsentGate";
import { MedicationTable } from "@/components/patients/MedicationTable";
import { MemoryProfileCard } from "@/components/patients/MemoryProfileCard";
import { PatientTimelineCard } from "@/components/patients/PatientTimelineCard";
import { ForgetPatientButton } from "@/components/patients/ForgetPatientButton";
import { PatientSwitcher } from "@/components/patients/PatientSwitcher";
import {
  AlertBox,
  Badge,
  Card,
  EmptyState,
  PageHeader
} from "@/components/ui/primitives";

export default async function PatientDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const patient = await getPatient(id);
  if (!patient) notFound();

  const hospitalSession = await requireHospital();
  const config = getConfig();
  const copy = config.pages.patientDetail;

  if (!(await getConsent(patient.id, hospitalSession.hospitalId))) {
    return (
      <ConsentGate
        title={copy.consentGateTitle}
        body={copy.consentGateBody}
        action={copy.consentGateAction}
        sentLabel={copy.consentGateSent}
        toastMessage={config.common.toasts.accessRequested}
        patientId={patient.id}
        patientName={patient.name}
        hospitalName={hospitalSession.hospital.name}
        errors={config.common.errors}
      />
    );
  }

  const [records, hospitalNames, doctors, patients] = await Promise.all([
    getRecordSet(patient.id),
    getHospitalNames(),
    getDoctors(),
    listPatientsForHospital(hospitalSession.hospitalId)
  ]);
  const doctorById = Object.fromEntries(doctors.map((item) => [item.id, item]));
  const memoryProfile = await getPatientProfile(
    patient.id,
    patient.name,
    records,
    hospitalNames
  );

  const drugGroups = config.alerts.drugGroups as Record<string, string[]>;
  function groupMembers(name: string): string {
    const key = Object.keys(drugGroups).find((group) => {
      const members = drugGroups[group].map((item) => item.toLowerCase());
      return group.toLowerCase() === name.toLowerCase() || members.includes(name.toLowerCase());
    });
    return key ? drugGroups[key].join(", ") : name;
  }

  return (
    <>
      <PageHeader
        badge={`${copy.badgePrefix}${patient.id}`}
        title={copy.titleTemplate.replace("{name}", patient.name)}
        emphasis={copy.titleEmphasisTemplate
          .replace("{age}", String(patient.age ?? "—"))
          .replace("{sex}", patient.sex ?? "—")}
        subtitle={copy.subtitle}
        actions={
          <>
            <Link href="/patients" className="btn btn-outline">
              {copy.backLabel}
            </Link>
            <PatientSwitcher
              patients={patients.map((item) => ({ id: item.id, name: item.name }))}
              currentId={patient.id}
              label={copy.switchLabel}
            />
            {showTechNotes ? (
              <Badge variant="success">
                {copy.spacePrefix}
                {patient.space}
              </Badge>
            ) : null}
            <Link href={`/patients/${patient.id}/visit`} className="btn btn-primary">
              {copy.newVisitLabel}
            </Link>
            <Link href={`/patients/${patient.id}/summary`} className="btn btn-outline">
              {copy.summaryLabel}
            </Link>
          </>
        }
      />

      <div className="grid-sidebar" data-scroll="zoom-in">
        <div className="stack">
          <Card hover>
            <div className="card-header">
              <div className="card-header-row">
                <h2 className="card-title">{copy.visitsTitle}</h2>
                <Badge>
                  {copy.visitsCountTemplate.replace("{count}", String(records.visits.length))}
                </Badge>
              </div>
            </div>
            <div className="card-body">
              {records.visits.length === 0 ? (
                <EmptyState>{copy.noVisits}</EmptyState>
              ) : (
                records.visits.map((visit) => {
                  const visitDoctor = doctorById[visit.doctorId];
                  const visitMedicines = records.medicines.filter(
                    (medicine) => medicine.visitId === visit.id
                  );
                  const visitTests = records.tests.filter((test) => test.visitId === visit.id);
                  const visitAllergies = records.allergies.filter(
                    (allergy) =>
                      allergy.recordedAt === visit.date &&
                      allergy.hospitalId === visit.hospitalId
                  );
                  return (
                    <div className="card visit-entry" key={visit.id}>
                      <div className="card-header">
                        <div className="card-header-row">
                          <strong>
                            {visit.date} · {hospitalNames[visit.hospitalId] ?? visit.hospitalId}
                          </strong>
                          <Badge variant="primary">
                            {visitDoctor?.name ?? visit.doctorId}
                          </Badge>
                        </div>
                        <p className="card-desc">
                          {copy.visitReasonLabel}: <strong>{visit.reason}</strong> ·{" "}
                          {copy.visitDiagnosisLabel}: <strong>{visit.diagnosis}</strong>
                        </p>
                      </div>
                      <div className="card-body" style={{ paddingTop: "0.25rem" }}>
                        <div className="visit-badges">
                          {visitAllergies.map((allergy) => (
                            <Badge key={allergy.id} variant="danger">
                              {copy.allergiesTitle}: {allergy.name}
                            </Badge>
                          ))}
                          {visitTests.map((test) => (
                            <Badge
                              key={test.id}
                              variant={test.status === "completed" ? "success" : "warning"}
                            >
                              {test.name} ({test.result})
                            </Badge>
                          ))}
                          {visitMedicines.map((medicine) => (
                            <Badge key={medicine.id}>
                              {medicine.name} {medicine.dose}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          <Card hover>
            <div className="card-header">
              <h2 className="card-title">{copy.medicationsTitle}</h2>
              <p className="card-desc">{copy.medicationsDescription}</p>
            </div>
            <MedicationTable
              medicines={records.medicines}
              copy={copy}
              common={config.common}
              hospitalNames={hospitalNames}
            />
          </Card>
        </div>

        <div className="stack">
          <Card hover>
            <div className="card-header">
              <h3 className="card-title">{copy.allergiesTitle}</h3>
            </div>
            <div className="card-body">
              {records.allergies.length === 0 ? (
                <EmptyState>{copy.noAllergies}</EmptyState>
              ) : (
                records.allergies.map((allergy) => (
                  <AlertBox key={allergy.id} variant="danger">
                    <strong>
                      {copy.allergySeverityTemplate
                        .replace("{name}", allergy.name)
                        .replace("{severity}", allergy.severity)}
                    </strong>
                    <div style={{ fontSize: "0.875rem", marginTop: 2 }}>
                      {copy.allergyRecordedTemplate
                        .replace("{date}", allergy.recordedAt)
                        .replace(
                          "{hospital}",
                          hospitalNames[allergy.hospitalId] ?? allergy.hospitalId
                        )
                        .replace("{group}", groupMembers(allergy.name))}
                    </div>
                  </AlertBox>
                ))
              )}
            </div>
          </Card>

          <Card hover>
            <div className="card-header">
              <h3 className="card-title">{copy.testsTitle}</h3>
            </div>
            <div className="card-body">
              {records.tests.length === 0 ? (
                <EmptyState>{copy.noTests}</EmptyState>
              ) : (
                records.tests.map((test) => (
                  <AlertBox key={test.id} variant="warning">
                    <strong>{test.name}</strong>
                    <div style={{ fontSize: "0.875rem", marginTop: 2 }}>
                      {copy.testResultTemplate
                        .replace("{date}", test.date)
                        .replace("{hospital}", hospitalNames[test.hospitalId] ?? test.hospitalId)
                        .replace("{result}", test.result)}
                    </div>
                  </AlertBox>
                ))
              )}
            </div>
          </Card>

          <MemoryProfileCard
            profile={memoryProfile}
            copy={config.common.memoryProfile}
            status={config.common.status}
            subject={patient.name}
          />

          <PatientTimelineCard
            records={records}
            hospitalNames={hospitalNames}
            copy={config.common.timeline}
          />

          <ForgetPatientButton
            patientId={patient.id}
            patientName={patient.name}
            copy={copy}
            common={config.common}
          />
        </div>
      </div>
    </>
  );
}
