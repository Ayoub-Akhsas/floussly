import type { CategoryTotal } from "@/types";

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
        .map((cat) => (
          <div key={cat.name} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <div
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                <span>{cat.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-medium">
                  {formatCurrency(cat.total, currency)}
                </span>
                <span className="text-muted-foreground">{cat.percentage}%</span>
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-muted">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${cat.percentage}%`,
                  backgroundColor: cat.color,
                }}
              />
            </div>
          </div>
        ))}
    </div>
  );
}
