import type { CategoryTotal } from "@/types";

const categoryColors = [
  "bg-indigo-500",
  "bg-pink-500",
  "bg-teal-500",
  "bg-amber-500",
  "bg-blue-500",
  "bg-emerald-500",
  "bg-rose-500",
];

function formatCurrency(amount: number, currency: string) {
  const symbols: Record<string, string> = {
    MAD: "MAD",
    EUR: "€",
    USD: "$",
  };
  return `${symbols[currency] ?? currency} ${(amount || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function CategoryBreakdown({
  categories,
  currency,
}: {
  categories: CategoryTotal[];
  currency: string;
}) {
  return (
    <div className="space-y-4">
      {categories
        .filter((c) => c.total > 0)
        .sort((a, b) => b.total - a.total)
        .map((cat, idx) => {
          const colorClass = categoryColors[idx % categoryColors.length]
          return (
            <div key={cat.name} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className={`h-3 w-3 rounded-full ${colorClass}`} />
                  <span>{cat.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">
                    {formatCurrency(cat.total, currency)}
                  </span>
                  <span className="text-muted-foreground">{cat.percentage}%</span>
                </div>
              </div>
              <div className="h-2 w-full rounded-full bg-white/5">
                <div
                  className={`h-full rounded-full transition-all ${colorClass}`}
                  style={{ width: `${cat.percentage}%` }}
                />
              </div>
            </div>
          )
        })}
    </div>
  );
}
