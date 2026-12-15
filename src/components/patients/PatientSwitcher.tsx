"use client";

import { useRouter } from "next/navigation";
import { selectPatient } from "@/lib/client/notify";

export function PatientSwitcher({
  patients,
  currentId,
  label
}: {
  patients: { id: string; name: string }[];
  currentId: string;
  label: string;
}) {
  const router = useRouter();
  return (
    <select
      className="input"
      style={{ width: "auto", minWidth: "180px", maxWidth: "240px" }}
      value={currentId}
      aria-label={label}
      onChange={(event) => {
        const nextId = event.target.value;
        selectPatient(nextId);
        router.push(`/patients/${nextId}`);
      }}
    >
      {patients.map((patient) => (
        <option key={patient.id} value={patient.id}>
          {patient.id} · {patient.name}
        </option>
      ))}
    </select>
  );
}
