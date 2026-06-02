"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "use-intl";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Loader2 } from "lucide-react";

type ExpenseData = {
  amount: number;
  description: string;
  categoryId: string;
  date: string;
};

interface Category {
  id: string;
  name: string;
  color: string;
}

interface ExpenseItem {
  id: string;
  amount: number;
  description: string;
  date: string;
  categoryId: string;
  category: { name: string; color: string } | null;
}

export function EditExpenseDialog({
  open,
  onOpenChange,
  expense,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense: ExpenseItem | null;
  onSuccess?: () => void;
}) {
  const t = useTranslations("ExpenseDialog");
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  const expenseSchema = z.object({
    amount: z.number().positive(t("validation.amountPositive")),
    description: z.string().min(1, t("validation.descriptionRequired")),
    categoryId: z.string().min(1, t("validation.categoryRequired")),
    date: z.string().min(1, t("validation.dateRequired")),
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ExpenseData>({
    resolver: zodResolver(expenseSchema),
  });

  const categoryId = watch("categoryId");

  useEffect(() => {
    if (open) {
      fetch("/api/expenses?type=categories")
        .then((r) => r.json())
        .then(setCategories)
        .catch(() => {});
    }
  }, [open]);

  useEffect(() => {
    if (expense) {
      reset({
        amount: expense.amount,
        description: expense.description,
        categoryId: expense.categoryId,
        date: new Date(expense.date).toISOString().split("T")[0],
      });
    }
  }, [expense, reset]);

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
      setCategories((prev) => [...prev, cat]);
      setValue("categoryId", cat.id);
      setNewCategoryName("");
      setShowNewCategory(false);
      toast.success(t("categoryCreated"));
    } catch {
      toast.error(t("categoryCreateFailed"));
    }
  };

  const onSubmit = async (data: ExpenseData) => {
    if (!expense) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, id: expense.id }),
      });
      if (!res.ok) throw new Error();
      toast.success(t("expenseUpdated"));
      reset();
      onOpenChange(false);
      onSuccess?.();
      router.refresh();
    } catch {
      toast.error(t("expenseUpdateFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("editTitle")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-amount">{t("amount")}</Label>
            <Input
              id="edit-amount"
              type="number"
              step="0.01"
              placeholder={t("amountPlaceholder")}
              {...register("amount", { valueAsNumber: true })}
            />
            {errors.amount && (
              <p className="text-sm text-destructive">{errors.amount.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-description">{t("description")}</Label>
            <Input
              id="edit-description"
              placeholder={t("descriptionPlaceholder")}
              {...register("description")}
            />
            {errors.description && (
              <p className="text-sm text-destructive">
                {errors.description.message}
              </p>
            )}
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
                value={categoryId}
                onValueChange={(v) => v && setValue("categoryId", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("categoryPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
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
            {errors.categoryId && (
              <p className="text-sm text-destructive">
                {errors.categoryId.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-date">{t("date")}</Label>
            <Input id="edit-date" type="date" {...register("date")} />
            {errors.date && (
              <p className="text-sm text-destructive">{errors.date.message}</p>
            )}
          </div>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("updateExpense")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
