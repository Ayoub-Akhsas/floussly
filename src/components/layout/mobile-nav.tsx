"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Receipt,
  BarChart3,
  Settings,
  Repeat,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/expenses", label: "Expenses", icon: Receipt },
  { href: "/subscriptions", label: "Subscriptions", icon: Repeat },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/ai-insights", label: "AI Insights", icon: Sparkles },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="flex md:hidden fixed bottom-4 left-4 right-4 h-16 bg-black/20 backdrop-blur-2xl border border-white/10 rounded-full items-center justify-around px-2 z-50 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
      {navItems.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "p-3 transition-colors",
              isActive
                ? "bg-white/15 text-white rounded-full shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                : "text-white/50 hover:text-white/80",
            )}
          >
            <item.icon className="size-6" />
          </Link>
        );
      })}
    </nav>
  );
}
