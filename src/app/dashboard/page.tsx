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
    <div className="min-h-screen flex flex-col bg-[#09090b]">
      <Navbar initialUser={user} />
      <main className="flex-1">
        <DashboardClient userName={user.name} userEmail={user.email} />
      </main>
    </div>
  );
}
