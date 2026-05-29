export type Currency = "MAD" | "EUR" | "USD";

export interface ExpenseWithCategory {
  id: string;
  userId: string;
  amount: number;
  description: string;
  categoryId: string;
  date: Date;
  createdAt: Date;
  category: {
    name: string;
    color: string;
    icon: string;
  };
}

export interface CategoryTotal {
  name: string;
  color: string;
  icon: string;
  total: number;
  percentage: number;
}

export interface DashboardData {
  salary: number;
  totalSpent: number;
  remaining: number;
  spentPercentage: number;
  categoryTotals: CategoryTotal[];
  recentExpenses: ExpenseWithCategory[];
  dailyAverage: number;
  currency: Currency;
  currentSavings: number;
}

export interface ExpenseFormData {
  amount: number;
  description: string;
  categoryId: string;
  date: string;
}

export interface SalaryFormData {
  amount: number;
  currency: Currency;
}

export interface CategoryFormData {
  name: string;
  color: string;
  icon: string;
}
