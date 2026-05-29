"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, Trash2, Loader2, Pencil, Download, Camera } from "lucide-react";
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

function generateCsv(expenses: ExpenseItem[]): string {
  const header = "Date,Description,Category,Amount (MAD)";
  const rows = expenses.map((e) => {
    const date = format(new Date(e.date), "yyyy-MM-dd");
    const description = escapeCsv(e.description);
    const category = escapeCsv(e.category?.name ?? "Uncategorized");
    const amount = e.amount.toFixed(2);
    return `${date},${description},${category},${amount}`;
  });
  return [header, ...rows].join("\r\n");
}

export function ExpensesClient({
  categories,
}: {
  categories: Category[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sort, setSort] = useState<string>("date_desc");
  const [data, setData] = useState<ExpenseResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [scanData, setScanData] = useState<{ amount: number; description: string; date: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleScanClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        const res = await fetch("/api/expenses/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageBase64: base64 }),
        });

        if (!res.ok) {
          const err = await res.json();
          toast.error(err.error ?? "Failed to scan receipt");
          return;
        }

        const data = await res.json();
        setScanData({
          amount: data.amount,
          description: data.title,
          date: data.date,
        });
        setAddDialogOpen(true);
      } catch {
        toast.error("Failed to scan receipt");
      } finally {
        setIsScanning(false);
      }
    };
    reader.onerror = () => {
      setIsScanning(false);
    };
    reader.readAsDataURL(file);

    e.target.value = "";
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

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      const res = await fetch(`/api/expenses`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error();
      toast.success("Expense deleted");
      fetchExpenses();
      router.refresh();
    } catch {
      toast.error("Failed to delete expense");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Expenses</h1>
        <p className="text-sm text-muted-foreground">
          View and manage your expenses
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search expenses..."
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
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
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
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="date_desc">Date (Newest)</SelectItem>
            <SelectItem value="date_asc">Date (Oldest)</SelectItem>
            <SelectItem value="amount_desc">Amount (Highest)</SelectItem>
            <SelectItem value="amount_asc">Amount (Lowest)</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          className="gap-1.5"
          onClick={handleScanClick}
          disabled={isScanning}
        >
          <Camera className="h-4 w-4" />
          {isScanning ? "Scanning..." : "Scan Receipt"}
        </Button>

        <input
          type="file"
          accept="image/*"
          capture="environment"
          ref={fileInputRef}
          className="hidden"
          onChange={handleFileChange}
        />

        <Button
          variant="outline"
          className="gap-1.5"
          disabled={!data?.items.length}
          onClick={() => {
            if (!data?.items.length) return;
            const csv = generateCsv(data.items);
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "floussly-expenses.csv";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }}
        >
          <Download className="h-4 w-4" />
          Export to CSV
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
              No expenses found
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
                        {exp.category?.name ?? "Uncategorized"} ·{" "}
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
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {data.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= data.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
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
