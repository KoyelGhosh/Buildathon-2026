import Link from "next/link";
import { AlertBox, Card, PageHeader } from "@/components/ui/primitives";

export function ConsentGate({
  title,
  body,
  action,
  hospitalName
}: {
  title: string;
  body: string;
  action: string;
  hospitalName: string;
}) {
  return (
    <>
      <PageHeader title={title} subtitle={body.replace("{hospital}", hospitalName)} />
      <Card className="consent-gate" scroll="zoom-in">
        <div className="card-body">
          <AlertBox variant="neutral">{body.replace("{hospital}", hospitalName)}</AlertBox>
          <Link href="/patients" className="btn btn-primary" style={{ width: "fit-content" }}>
            {action}
          </Link>
        </div>
      </Card>
    </>
  );
}
