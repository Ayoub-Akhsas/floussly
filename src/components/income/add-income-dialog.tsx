"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "use-intl";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AddIncomeDialog({
  open,
  onOpenChange,
  defaultAmount = 0,
  defaultDescription,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultAmount?: number;
  defaultDescription?: string;
}) {
  const t = useTranslations("IncomeDialog");
  const router = useRouter();

  const toDateInput = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(toDateInput(new Date()));
  const [amountError, setAmountError] = useState("");

  useEffect(() => {
    if (open) {
      setAmount(defaultAmount > 0 ? String(defaultAmount) : "");
      setDescription(defaultDescription ?? t("defaultDescription"));
      setDate(toDateInput(new Date()));
      setAmountError("");
    }
  }, [open, defaultAmount, defaultDescription, t]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAmountError("");

    const parsed = parseFloat(amount);
    if (!amount || isNaN(parsed) || parsed <= 0) {
      setAmountError(t("validation.amountPositive"));
      return;
    }

    if (!date) {
      toast.error(t("validation.dateRequired"));
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "income",
          amount: parsed,
          description,
          date,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success(t("incomeAdded"));
      setAmount("");
      setDescription("");
      setDate(toDateInput(new Date()));
      onOpenChange(false);
      router.refresh();
    } catch {
      toast.error(t("incomeAddFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">{t("amount")}</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              placeholder={t("amountPlaceholder")}
              className="bg-white/5 border-white/10 backdrop-blur-sm focus:ring-1 focus:ring-white/30"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setAmountError("");
              }}
            />
            {amountError && (
              <p className="text-sm text-destructive">{amountError}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">{t("description")}</Label>
            <Input
              id="description"
              placeholder={t("descriptionPlaceholder")}
              className="bg-white/5 border-white/10 backdrop-blur-sm focus:ring-1 focus:ring-white/30"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="date">{t("date")}</Label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full bg-white/5 border border-white/10 rounded-md p-2 text-white outline-none focus:ring-2 focus:ring-primary [color-scheme:dark]"
            />
          </div>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("addIncome")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
