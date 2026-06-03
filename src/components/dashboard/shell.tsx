"use client";

import { signOut, useSession } from "next-auth/react";
import { useTranslations } from "use-intl";
import { Link } from "@/lib/navigation";
import { Bell, Wallet } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState, useEffect, useCallback } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { LanguageSwitcher } from "@/components/language-switcher";

export function DashboardShell({
  children,
}: {
  userName: string;
  children: React.ReactNode;
}) {
  const tn = useTranslations("Notifications");
  const tnav = useTranslations("Navigation");
  const { data: session } = useSession();

  const initials = (session?.user?.name ?? "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const [notifications, setNotifications] = useState<{ id: string; name: string; amount: number; billingCycle: string; nextBillingDate: string }[]>([]);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  return (
    <div className="flex min-h-screen">
      <Sidebar mobileOpen={false} onMobileClose={() => {}} />

      <MobileNav />

      <div className="flex flex-1 flex-col lg:pl-[112px]">
        <header className="w-full h-20 flex items-center justify-between px-6 md:px-8 bg-transparent z-40 shrink-0">
          <Link href="/dashboard">
            <div className="flex items-center gap-2">
              <Wallet className="w-6 h-6 text-white " />
              <span className="text-white font-bold text-xl tracking-wide">floussly</span>
            </div>
          </Link>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <DropdownMenu>
              <DropdownMenuTrigger className="relative flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
                <Bell className="h-5 w-5" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500 ring-2 ring-background" />
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                {notifications.length === 0 ? (
                  <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                    {tn("noUpcomingDue")}
                  </div>
                ) : (
                  notifications.map((n) => {
                    const d = new Date(n.nextBillingDate);
                    const now = new Date();
                    const isOverdue = d < now;
                    return (
                      <DropdownMenuItem key={n.id} className="flex flex-col items-start gap-0.5 px-3 py-2.5 cursor-default" disabled>
                        <span className="text-sm font-medium">{n.name}</span>
                        <span className="text-xs text-muted-foreground">
                          MAD {n.amount.toLocaleString()} · {isOverdue ? tn("overdue") : tn("due")} {d.toLocaleDateString()}
                        </span>
                      </DropdownMenuItem>
                    );
                  })
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger className="cursor-pointer">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="text-xs">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => window.location.href = "/settings"}>
                  {tnav("settings")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/login" })}>
                  {tnav("signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 md:p-6 lg:p-8 lg:pb-8">{children}</main>
      </div>
    </div>
  );
}
