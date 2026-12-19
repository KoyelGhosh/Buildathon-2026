"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, ApprovalRequest } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";

export function PatientRequestsList({
  requests,
  copy,
  errors
}: {
  requests: ApprovalRequest[];
  copy: AppConfig["pages"]["patientPortal"]["requests"];
  errors: AppConfig["common"]["errors"];
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  async function decide(request: ApprovalRequest, decision: "approve" | "reject") {
    setPending(request.id);
    try {
      await api.decideRequest(request.id, decision);
      if (decision === "reject") {
        toast.success(copy.rejectedToast);
      } else if (request.kind === "access") {
        toast.success(copy.approvedAccessToast.replace("{hospital}", request.hospitalName ?? ""));
      } else {
        toast.success(copy.approvedRecordToast);
      }
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setPending(null);
    }
  }

  if (requests.length === 0) {
    return (
      <Card scroll="zoom-in">
        <EmptyState>
          <strong>{copy.emptyTitle}</strong>
          <div>{copy.emptyBody}</div>
        </EmptyState>
      </Card>
    );
  }

  return (
    <div className="stack" data-scroll="zoom-in">
      {requests.map((request) => {
        const isAccess = request.kind === "access";
        const hospital = request.hospitalName ?? request.hospitalId;
        const details =
          !isAccess && typeof request.payload.date === "string"
            ? copy.recordDetailsTemplate
                .replace("{date}", String(request.payload.date))
                .replace("{reason}", String(request.payload.reason ?? ""))
                .replace("{diagnosis}", String(request.payload.diagnosis ?? ""))
            : null;
        return (
          <Card key={request.id} hover>
            <div className="card-header">
              <div className="card-header-row">
                <h2 className="card-title">
                  {isAccess ? copy.accessTitle : copy.recordTitle}
                </h2>
                <Badge variant={isAccess ? "warning" : "primary"}>{hospital}</Badge>
              </div>
              <p className="card-desc">
                <strong>{hospital}</strong>{" "}
                {isAccess ? copy.accessBody : copy.recordBody}
              </p>
              {details ? <span className="card-desc">{details}</span> : null}
            </div>
            <div className="card-body">
              <div className="inline-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={pending === request.id}
                  onClick={() => decide(request, "approve")}
                >
                  {pending === request.id ? copy.workingButton : copy.approveButton}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={pending === request.id}
                  onClick={() => decide(request, "reject")}
                >
                  {copy.rejectButton}
                </button>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
