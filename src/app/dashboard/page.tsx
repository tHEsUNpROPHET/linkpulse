import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSession();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4EE]">
      <Navbar initialUser={user} />
      <main className="flex-1">
        <DashboardClient userName={user.name} userEmail={user.email} />
      </main>
      <footer className="border-t border-[#DFDCD2] bg-[#F6F4EE]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 text-xs text-[#8A867C] sm:px-6">
          <span>LinkPulse · Built by Wojciech Kozłowski</span>
          <span className="font-mono text-[11px]">PostgreSQL Live</span>
        </div>
      </footer>
    </div>
  );
}
