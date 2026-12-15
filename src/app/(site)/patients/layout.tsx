import { requireDoctor } from "@/lib/session";

export default async function PatientsLayout({ children }: { children: React.ReactNode }) {
  await requireDoctor();
  return children;
}
