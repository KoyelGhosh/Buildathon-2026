import Link from "next/link";
import { notFound } from "next/navigation";
import { getConfig } from "@/lib/config/load";
import { showTechNotes } from "@/lib/env";
import { getDoctors } from "@/lib/repositories/doctors";
import { getRecordSet } from "@/lib/repositories/clinical";
import {
  getConsent,
  getPatient,
  listPatientsForDoctor
} from "@/lib/repositories/patients";
import { hospitalForDate, hospitalForTest, hospitalLabel } from "@/lib/hospital";
import { getPatientProfile } from "@/lib/memory";
import { requireDoctor } from "@/lib/session";
import { MemoryProfileCard } from "@/components/patients/MemoryProfileCard";
import { PatientTimelineCard } from "@/components/patients/PatientTimelineCard";
import { PatientSwitcher } from "@/components/patients/PatientSwitcher";
import {
  AlertBox,
  Badge,
  Card,
  EmptyState,
  PageHeader
} from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function PatientDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireDoctor();
  const config = getConfig();
  const copy = config.pages.patientDetail;

  if (!(await getConsent(id, session.doctor.id))) {
    return (
      <>
        <PageHeader
          title={copy.noConsentTitle}
          subtitle={copy.noConsentBody}
          actions={
            <Link href="/patients" className="btn btn-outline">
              {copy.backLabel}
            </Link>
          }
        />
        <Card scroll="zoom-in">
          <div className="card-body">
            <AlertBox variant="neutral">{copy.noConsentBody}</AlertBox>
          </div>
        </Card>
      </>
    );
  }

  const patient = await getPatient(id);
  if (!patient) notFound();

  const [records, doctors, patients] = await Promise.all([
    getRecordSet(patient.id),
    getDoctors(),
    listPatientsForDoctor(session.doctor.id)
  ]);
  const doctorById = Object.fromEntries(doctors.map((item) => [item.id, item]));
  const memoryProfile = await getPatientProfile(patient.id, patient.name, records);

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
          </>
        }
      />

      <AlertBox variant="neutral">{copy.readOnlyNote}</AlertBox>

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
                    (allergy) => allergy.recordedAt === visit.date
                  );
                  return (
                    <div className="card visit-entry" key={visit.id}>
                      <div className="card-header">
                        <div className="card-header-row">
                          <strong>
                            {visit.date} · {hospitalLabel(visit.hospitalName)}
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
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {copy.medHeaders.map((header) => (
                      <th key={header}>{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {records.medicines.length === 0 ? (
                    <tr>
                      <td colSpan={copy.medHeaders.length}>{copy.noMedications}</td>
                    </tr>
                  ) : (
                    records.medicines.map((medicine) => (
                      <tr key={medicine.id}>
                        <td>
                          <strong>{medicine.name}</strong>
                        </td>
                        <td>{medicine.dose}</td>
                        <td>{medicine.prescribedAt}</td>
                        <td>
                          <Badge
                            variant={medicine.status === "active" ? "success" : "default"}
                          >
                            {medicine.status === "active"
                              ? config.common.status.active
                              : config.common.status.stopped}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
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
                          hospitalLabel(hospitalForDate(records.visits, allergy.recordedAt))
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
                        .replace(
                          "{hospital}",
                          hospitalLabel(hospitalForTest(records.visits, test))
                        )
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

          <PatientTimelineCard records={records} copy={config.common.timeline} />
        </div>
      </div>
    </>
  );
}
