import { Sidebar } from "@/components/layout/sidebar";
import { AuthGuard } from "@/components/layout/auth-guard";
import { GuestBanner } from "@/components/layout/guest-banner";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <div className="flex flex-col h-screen bg-neutral-50 print:block print:h-auto print:bg-white">
        <GuestBanner />
        <div className="flex flex-1 overflow-hidden print:block print:overflow-visible">
          <Sidebar />
          <main className="flex-1 min-w-0 overflow-y-auto pt-16 lg:pt-0 print:overflow-visible print:pt-0">
            <div className="p-4 sm:p-6 print:p-0">{children}</div>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
