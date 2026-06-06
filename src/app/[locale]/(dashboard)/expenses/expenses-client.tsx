"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "use-intl";
import { useRouter } from "next/navigation";
import { Search, Trash2, Loader2, Pencil, Download } from "lucide-react";
import { useEventStream } from "@/hooks/use-event-stream";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { format } from "date-fns";
import { EditExpenseDialog } from "@/components/expenses/edit-expense-dialog";
import { AddExpenseDialog } from "@/components/expenses/add-expense-dialog";
import { ScanReceiptButton } from "@/components/expenses/scan-receipt-button";
import { ExpandableSpeedDial } from "@/components/layout/expandable-speed-dial";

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

interface ExpenseResponse {
  items: ExpenseItem[];
  total: number;
  page: number;
  totalPages: number;
}

function formatCurrency(amount: number) {
  return `MAD ${amount.toLocaleString()}`;
}

function escapeCsv(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function ExpensesClient({
  categories,
}: {
  categories: Category[];
}) {
  const t = useTranslations("Expenses");
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sort, setSort] = useState<string>("date_desc");
  const [data, setData] = useState<ExpenseResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [scanData, setScanData] = useState<{ amount: number; description: string; date: string } | null>(null);

  const handleScanComplete = (data: { amount: number; description: string; date: string }) => {
    setScanData(data);
    setAddDialogOpen(true);
  };

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (categoryFilter && categoryFilter !== "all") {
        params.set("category", categoryFilter);
      }
      params.set("sort", sort);
      params.set("page", page.toString());
      params.set("limit", "20");

      const res = await fetch(`/api/expenses?${params}`);
      const json = await res.json();
      setData(json);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, sort, page]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const handleStreamEvent = useCallback((event: { type: string }) => {
    if (event.type.startsWith("expense:") || event.type.startsWith("income:") || event.type.startsWith("category:") || event.type === "salary:updated") {
      fetchExpenses();
    }
  }, [fetchExpenses]);
  useEventStream(handleStreamEvent);

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      const res = await fetch(`/api/expenses`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error();
      toast.success(t("deleted"));
      fetchExpenses();
      router.refresh();
    } catch {
      toast.error(t("deleteFailed"));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t("searchPlaceholder")}
            className="pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select
          value={categoryFilter}
          onValueChange={(v) => {
            if (v) setCategoryFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder={t("allCategories")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allCategories")}</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={sort}
          onValueChange={(v) => {
            if (v) setSort(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder={t("sortBy")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="date_desc">{t("dateNewest")}</SelectItem>
            <SelectItem value="date_asc">{t("dateOldest")}</SelectItem>
            <SelectItem value="amount_desc">{t("amountHighest")}</SelectItem>
            <SelectItem value="amount_asc">{t("amountLowest")}</SelectItem>
          </SelectContent>
        </Select>
        <ScanReceiptButton onScanComplete={handleScanComplete} className="gap-1.5" />

        <Button
          variant="outline"
          className="gap-1.5"
          disabled={!data?.items.length}
          onClick={() => {
            if (!data?.items.length) return;
            const csv = [t("csvHeader")];
            for (const e of data.items) {
              const date = format(new Date(e.date), "yyyy-MM-dd");
              const description = escapeCsv(e.description);
              const category = escapeCsv(e.category?.name ?? t("uncategorized"));
              const amount = e.amount.toFixed(2);
              csv.push(`${date},${description},${category},${amount}`);
            }
            const blob = new Blob([csv.join("\r\n")], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = t("csvFilename");
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }}
        >
          <Download className="h-4 w-4" />
          {t("exportCsv")}
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : data?.items.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {t("noExpenses")}
            </div>
          ) : (
            <div className="divide-y">
              {data?.items.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between px-4 py-3 sm:px-6"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: exp.category?.color ?? "#6366f1",
                      }}
                    />
                    <div>
                      <p className="text-sm font-medium">{exp.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {exp.category?.name ?? t("uncategorized")} ·{" "}
                        {format(new Date(exp.date), "MMM d, yyyy")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium">
                      -{formatCurrency(exp.amount)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={() => setEditingExpense(exp)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(exp.id)}
                      disabled={deleting === exp.id}
                    >
                      {deleting === exp.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            {t("previous")}
          </Button>
          <span className="text-sm text-muted-foreground">
            {t("page", { current: page, total: data.totalPages })}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= data.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            {t("next")}
          </Button>
        </div>
      )}

      <AddExpenseDialog
        open={addDialogOpen}
        onOpenChange={(open) => {
          setAddDialogOpen(open);
          if (!open) setScanData(null);
        }}
        defaultValues={scanData ?? undefined}
        hideTrigger
      />

      <ExpandableSpeedDial
        onAddExpense={() => setAddDialogOpen(true)}
        onAddIncome={() => {}}
        onScanComplete={handleScanComplete}
      />

      <EditExpenseDialog
        open={editingExpense !== null}
        onOpenChange={(open) => {
          if (!open) setEditingExpense(null);
        }}
        expense={editingExpense}
        onSuccess={() => {
          setEditingExpense(null);
          fetchExpenses();
        }}
      />
    </div>
  );
}
