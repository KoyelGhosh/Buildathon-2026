import type { AppConfig } from "@/lib/config/types";
import { AlertBox, Card, PageHeader } from "@/components/ui/primitives";
import { RequestAccessButton } from "@/components/patients/RequestAccessButton";

/**
 * Phase 4 gate: a hospital without consent cannot read the record. The only
 * action is to ask the patient, who approves or rejects in their own portal.
 */
export function ConsentGate({
  title,
  body,
  action,
  sentLabel,
  toastMessage,
  patientId,
  patientName,
  hospitalName,
  errors
}: {
  title: string;
  body: string;
  action: string;
  sentLabel: string;
  toastMessage: string;
  patientId: string;
  patientName: string;
  hospitalName: string;
  errors: AppConfig["common"]["errors"];
}) {
  return (
    <>
      <PageHeader title={title} subtitle={body.replace("{hospital}", hospitalName)} />
      <Card className="consent-gate" scroll="zoom-in">
        <div className="card-body">
          <AlertBox variant="neutral">{body.replace("{hospital}", hospitalName)}</AlertBox>
          <RequestAccessButton
            patientId={patientId}
            patientName={patientName}
            label={action}
            sentLabel={sentLabel}
            toastMessage={toastMessage}
            errors={errors}
          />
        </div>
      </Card>
    </>
  );
}
