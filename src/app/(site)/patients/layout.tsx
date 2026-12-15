import { requireHospital } from "@/lib/session";

export default async function PatientsLayout({ children }: { children: React.ReactNode }) {
  await requireHospital();
  return children;
}
