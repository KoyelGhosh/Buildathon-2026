"use client";

import { useEffect } from "react";
import { selectPatient } from "@/lib/client/notify";

export function SelectPatientOnMount({ patientId }: { patientId: string }) {
  useEffect(() => {
    selectPatient(patientId);
  }, [patientId]);
  return null;
}
