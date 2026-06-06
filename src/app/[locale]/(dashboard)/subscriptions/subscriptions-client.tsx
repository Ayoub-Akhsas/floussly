"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "use-intl";
import { useRouter } from "next/navigation";
import {
  Plus,
  Loader2,
  Calendar,
  Repeat,
  CreditCard,
  ArrowRight,
} from "lucide-react";
import { useEventStream } from "@/hooks/use-event-stream";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { format, formatDistanceToNow } from "date-fns";

interface Category {
  id: string;
  name: string;
  color: string;
}

interface SubscriptionItem {
  id: string;
  name: string;
  amount: number;
  billingCycle: string;
  categoryId: string;
  nextBillingDate: string;
  createdAt: string;
  category: { name: string; color: string } | null;
}

function formatCurrency(amount: number) {
  return `MAD ${amount.toLocaleString()}`;
}

export function SubscriptionsClient({
  categories,
}: {
  categories: Category[];
}) {
  const t = useTranslations("Subscriptions");
  const router = useRouter();
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [localCategories, setLocalCategories] = useState<Category[]>(categories);

  const [form, setForm] = useState({
    name: "",
    amount: "",
    billingCycle: "monthly",
    categoryId: "",
    nextBillingDate: new Date().toISOString().split("T")[0],
  });

  const fetchSubscriptions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/subscriptions");
      const json = await res.json();
      setSubscriptions(json);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  const handleStreamEvent = useCallback((event: { type: string }) => {
    if (event.type.startsWith("subscription:")) {
      fetchSubscriptions();
    }
  }, [fetchSubscriptions]);
  useEventStream(handleStreamEvent);

  const handlePay = async (id: string) => {
    setPayingId(id);
    try {
      const res = await fetch("/api/subscriptions/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error();
      toast.success(t("paid"));
      fetchSubscriptions();
      router.refresh();
    } catch {
      toast.error(t("paidFailed"));
    } finally {
      setPayingId(null);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "category",
          name: newCategoryName.trim(),
        }),
      });
      if (!res.ok) throw new Error();
      const cat = await res.json();
      setLocalCategories((prev) => [...prev, cat]);
      setForm((prev) => ({ ...prev, categoryId: cat.id }));
      setNewCategoryName("");
      setShowNewCategory(false);
      toast.success(t("categoryCreated"));
    } catch {
      toast.error(t("categoryCreateFailed"));
    }
  };

  const handleCreate = async () => {
    if (!form.name || !form.amount || !form.categoryId || !form.nextBillingDate) {
      toast.error(t("fillFields"));
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          amount: parseFloat(form.amount),
          billingCycle: form.billingCycle,
          categoryId: form.categoryId,
          nextBillingDate: form.nextBillingDate,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success(t("created"));
      setDialogOpen(false);
      setForm({
        name: "",
        amount: "",
        billingCycle: "monthly",
        categoryId: "",
        nextBillingDate: new Date().toISOString().split("T")[0],
      });
      fetchSubscriptions();
      router.refresh();
    } catch {
      toast.error(t("createFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("subtitle")}
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger render={<Button><Plus /> {t("addSubscription")}</Button>} />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("newSubscription")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="sub-name">{t("name")}</Label>
                <Input
                  id="sub-name"
                  placeholder={t("namePlaceholder")}
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sub-amount">{t("amount")}</Label>
                <Input
                  id="sub-amount"
                  type="number"
                  step="0.01"
                  placeholder={t("amountPlaceholder")}
                  value={form.amount}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, amount: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sub-cycle">{t("billingCycle")}</Label>
                <Select
                  value={form.billingCycle}
                  onValueChange={(v) =>
                    v && setForm((prev) => ({ ...prev, billingCycle: v }))
                  }
                >
                  <SelectTrigger id="sub-cycle">
                    <SelectValue placeholder={t("cyclePlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">{t("weekly")}</SelectItem>
                    <SelectItem value="monthly">{t("monthly")}</SelectItem>
                    <SelectItem value="quarterly">{t("quarterly")}</SelectItem>
                    <SelectItem value="yearly">{t("yearly")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t("category")}</Label>
                {showNewCategory ? (
                  <div className="flex gap-2">
                    <Input
                      placeholder={t("categoryNamePlaceholder")}
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                    />
                    <Button type="button" size="sm" onClick={handleAddCategory}>
                      {t("add")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowNewCategory(false)}
                    >
                      {t("cancel")}
                    </Button>
                  </div>
                ) : (
                  <Select
                    value={form.categoryId}
                    onValueChange={(v) =>
                      v && setForm((prev) => ({ ...prev, categoryId: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("categoryPlaceholder")} />
                    </SelectTrigger>
                    <SelectContent>
                      {localCategories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          <div className="flex items-center gap-2">
                            <div
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            {cat.name}
                          </div>
                        </SelectItem>
                      ))}
                      <Button
                        type="button"
                        variant="ghost"
                        className="w-full justify-start text-sm"
                        onClick={() => setShowNewCategory(true)}
                      >
                        <Plus className="mr-2 h-3 w-3" />
                        {t("newCategory")}
                      </Button>
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="sub-date">{t("nextBillingDate")}</Label>
                <Input
                  id="sub-date"
                  type="date"
                  value={form.nextBillingDate}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      nextBillingDate: e.target.value,
                    }))
                  }
                />
              </div>
              <Button
                className="w-full"
                onClick={handleCreate}
                disabled={submitting}
              >
                {submitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {t("create")}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : subscriptions.length === 0 ? (
        <div className="py-12 text-center text-sm text-muted-foreground">
          {t("empty")}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subscriptions.map((sub) => {
            const nextDate = new Date(sub.nextBillingDate);
            const now = new Date();
            const isOverdue = nextDate < now;

            return (
              <Card key={sub.id} size="sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Repeat className="h-4 w-4 text-muted-foreground" />
                    {sub.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-2xl font-bold">
                    {formatCurrency(sub.amount)}
                    <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                      /{sub.billingCycle === "weekly" ? t("weekly").toLowerCase() : sub.billingCycle === "monthly" ? t("monthly").toLowerCase() : sub.billingCycle === "quarterly" ? t("quarterly").toLowerCase() : t("yearly").toLowerCase()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>
                      {t("next", { date: format(nextDate, "MMM d, yyyy") })}
                    </span>
                    <span className="ml-auto text-xs">
                      {isOverdue
                        ? t("overdue", { distance: formatDistanceToNow(nextDate) })
                        : t("inTime", { distance: formatDistanceToNow(nextDate) })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CreditCard className="h-3 w-3" />
                    <span>
                      {sub.category?.name ?? t("uncategorized")}
                    </span>
                  </div>

                  <Button
                    className="w-full gap-1.5"
                    size="sm"
                    onClick={() => handlePay(sub.id)}
                    disabled={payingId === sub.id}
                  >
                    {payingId === sub.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                    {t("markAsPaid")}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
