import Link from "next/link";
import { getConfig } from "@/lib/config/load";
import { Card, PageHeader } from "@/components/ui/primitives";

export default function NotFound() {
  const config = getConfig();
  return (
    <main className="container">
      <PageHeader
        badge={config.common.errors.NOT_FOUND}
        title="404"
        emphasis={config.brand.name}
        subtitle={config.meta.description}
        actions={
          <Link href="/" className="btn btn-primary">
            {config.brand.name}
          </Link>
        }
      />
      <Card>
        <div className="card-body">
          <Link href="/patients" className="btn btn-outline" style={{ width: "fit-content" }}>
            {config.navigation.items[2].label}
          </Link>
        </div>
      </Card>
    </main>
  );
}
