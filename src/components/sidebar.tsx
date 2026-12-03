"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  HandHeart,
  Inbox,
  LayoutDashboard,
  Settings,
  Shield,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/components/ui";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/leden", label: "Leden", icon: Users },
  { href: "/teams", label: "Teams", icon: Shield },
  { href: "/agenda", label: "Trainingen & wedstrijden", icon: CalendarDays },
  { href: "/vrijwilligers", label: "Vrijwilligers", icon: HandHeart },
  { href: "/contributie", label: "Contributie", icon: Wallet },
  { href: "/instellingen", label: "Instellingen", icon: Settings },
];

export function Sidebar({ inboxCount }: { inboxCount: number }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-0.5">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100",
            )}
          >
            <Icon className="size-4 shrink-0" />
            <span className="flex-1">{label}</span>
            {href === "/inbox" && inboxCount > 0 && (
              <span
                className={cn(
                  "rounded-full px-2 text-xs tabular-nums",
                  active ? "bg-white/20" : "bg-red-100 text-red-700",
                )}
              >
                {inboxCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
