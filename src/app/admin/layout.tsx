import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import AdminLayout from "@/components/admin/AdminLayout";
import { getSessionUser } from "@/lib/auth";

async function AdminGate({ children }: { children: ReactNode }) {
  const user = await getSessionUser();

  if (!user) {
    redirect("/auth?from=/admin");
  }

  if (user.role === "customer") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <h1 className="font-display text-3xl font-medium mb-4">
            Access Denied
          </h1>
          <p className="text-muted-foreground mb-6">
            You don&apos;t have permission to access this area.
          </p>
          <Link
            href="/"
            className="inline-block px-6 py-3 bg-primary text-primary-foreground text-sm font-medium tracking-wider hover:bg-primary/90 transition-colors"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  return <AdminLayout initialRole={user.role}>{children}</AdminLayout>;
}

export default function AdminSectionLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-midnight flex items-center justify-center text-muted-foreground text-sm">
          Loading Atelier...
        </div>
      }
    >
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
