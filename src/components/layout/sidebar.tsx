"use client";

import { useTranslations } from "use-intl";
import { Link, usePathname } from "@/lib/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";
import {
  LayoutDashboard,
  Receipt,
  BarChart3,
  Settings,
  LogOut,
  Wallet,
  Repeat,
  Sparkles,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/" as const, labelKey: "Navigation.dashboard", icon: LayoutDashboard },
  { href: "/expenses" as const, labelKey: "Navigation.expenses", icon: Receipt },
  { href: "/subscriptions" as const, labelKey: "Navigation.subscriptions", icon: Repeat },
  { href: "/analytics" as const, labelKey: "Navigation.analytics", icon: BarChart3 },
  { href: "/ai-insights" as const, labelKey: "Navigation.aiInsights", icon: Sparkles },
  { href: "/settings" as const, labelKey: "Navigation.settings", icon: Settings },
];

export function Sidebar({
  mobileOpen,
  onMobileClose,
}: {
  mobileOpen: boolean;
  onMobileClose: () => void;
}) {
  const pathname = usePathname();
  const t = useTranslations();
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <aside
      className={cn(
        "hidden md:flex fixed top-1/2 -translate-y-1/2 left-4 z-50 h-fit rounded-[40px] flex-col py-6 bg-black/20 backdrop-blur-2xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.4)] transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] overflow-hidden lg:translate-x-0",
        isExpanded ? "w-[240px] px-4 items-start" : "w-[80px] px-0 items-center",
        mobileOpen ? "translate-x-0" : "-translate-x-[120px]",
      )}
    >
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={cn(
          "p-3 mb-6 rounded-full hover:bg-white/10 transition-colors flex items-center justify-center min-w-[48px] h-12 text-white/70 hover:text-white",
          isExpanded ? "self-end mr-2" : "self-center",
        )}
      >
        <Menu className={cn("size-5 transition-transform duration-500", isExpanded && "rotate-180")} />
      </button>

      <nav className={cn("flex flex-col gap-1 w-full", isExpanded ? "items-start" : "items-center")}>
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => { onMobileClose(); setIsExpanded(false); }}
              className={cn(
                "flex items-center gap-3 rounded-2xl transition-all duration-300 hover:bg-white/10 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] whitespace-nowrap",
                isExpanded ? "w-full px-3 py-3" : "p-3",
                isActive
                  ? "bg-white/15 text-white"
                  : "text-white/70 hover:text-white",
              )}
            >
              <item.icon className="size-6 shrink-0" />
              {isExpanded && <span className="text-sm font-medium">{t(item.labelKey)}</span>}
            </Link>
          );
        })}
      </nav>

      <button
        onClick={() => signOut({ callbackUrl: "/login" })}
        className={cn(
          "mt-8 flex items-center gap-3 rounded-2xl transition-all duration-300 hover:bg-white/10 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] text-white/70 hover:text-white whitespace-nowrap",
          isExpanded ? "w-full px-3 py-3" : "p-3",
        )}
      >
        <LogOut className="size-6 shrink-0" />
        {isExpanded && <span className="text-sm font-medium">{t("Navigation.signOut")}</span>}
      </button>
    </aside>
  );
}
