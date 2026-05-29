"use client";

import { useEffect, useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import type { CategoryFormData } from "@/types";

const expenseSchema = z.object({
  amount: z.number().positive("Amount must be positive"),
  description: z.string().min(1, "Description is required"),
  categoryId: z.string().min(1, "Category is required"),
  date: z.string().min(1, "Date is required"),
});

type ExpenseData = z.infer<typeof expenseSchema>;

interface Category {
  id: string;
  name: string;
  color: string;
}

export function AddExpenseDialog({
  open,
  onOpenChange,
  defaultValues,
  hideTrigger,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultValues?: { amount?: number; description?: string; date?: string };
  hideTrigger?: boolean;
}) {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ExpenseData>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      date: new Date().toISOString().split("T")[0],
    },
  });

  const categoryId = watch("categoryId");

  useEffect(() => {
    if (defaultValues) {
      reset({
        amount: defaultValues.amount ?? 0,
        description: defaultValues.description ?? "",
        date: defaultValues.date ?? new Date().toISOString().split("T")[0],
        categoryId: "",
      });
    }
  }, [defaultValues, reset]);

  useEffect(() => {
    fetch("/api/expenses?type=categories")
      .then((r) => r.json())
      .then(setCategories)
      .catch(() => {});
  }, [open]);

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
      toast.success("Category created");
    } catch {
      toast.error("Failed to create category");
    }
  };

  const onSubmit = async (data: ExpenseData) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, type: "expense" }),
      });
      if (!res.ok) throw new Error();
      toast.success("Expense added");
      reset();
      onOpenChange(false);
      router.refresh();
    } catch {
      toast.error("Failed to add expense");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {!hideTrigger && (
        <DialogTrigger
          className="fixed bottom-6 right-6 z-40"
          render={<Button size="icon" className="h-14 w-14 rounded-full shadow-lg" />}
        >
          <Plus className="h-6 w-6" />
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Expense</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              placeholder="0.00"
              {...register("amount", { valueAsNumber: true })}
            />
            {errors.amount && (
              <p className="text-sm text-destructive">{errors.amount.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              placeholder="What did you spend on?"
              {...register("description")}
            />
            {errors.description && (
              <p className="text-sm text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            {showNewCategory ? (
              <div className="flex gap-2">
                <Input
                  placeholder="Category name"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                />
                <Button type="button" size="sm" onClick={handleAddCategory}>
                  Add
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowNewCategory(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Select
                value={categoryId}
                onValueChange={(v) => v && setValue("categoryId", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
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
                    New Category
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
            <Label htmlFor="date">Date</Label>
            <Input id="date" type="date" {...register("date")} />
            {errors.date && (
              <p className="text-sm text-destructive">{errors.date.message}</p>
            )}
          </div>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Add Expense
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
