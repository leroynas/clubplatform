import { LogOut } from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { getSession } from "@/lib/session";
import { signOut } from "@/app/login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, club, displayName, user } = await getSession();
  const { count } = await supabase
    .from("emails")
    .select("id", { count: "exact", head: true })
    .eq("status", "nieuw");

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-3 py-5">
        <div className="mb-6 px-3">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Clubplatform</p>
          <p className="mt-1 text-lg font-semibold">{club.name}</p>
          <p className="text-xs capitalize text-slate-500">{club.sport}</p>
        </div>
        <Sidebar inboxCount={count ?? 0} />
        <div className="mt-auto border-t border-slate-100 px-3 pt-4">
          <p className="truncate text-sm font-medium">{displayName}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
          <form action={signOut}>
            <button className="mt-3 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900">
              <LogOut className="size-4" /> Uitloggen
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-8 py-8">{children}</main>
    </div>
  );
}
