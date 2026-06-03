export type Currency = "MAD" | "EUR" | "USD";

export interface ExpenseWithCategory {
  id: string;
  userId: string;
  amount: number;
  description: string;
  categoryId: string | null;
  type: "income" | "expense";
  date: Date;
  createdAt: Date;
  category: {
    name: string;
    color: string;
    icon: string;
  } | null;
}

export interface CategoryTotal {
  name: string;
  color: string;
  icon: string;
  total: number;
  percentage: number;
}

export interface DailyTotal {
  date: string;
  total: number;
}

export interface DashboardData {
  totalSpent: number;
  currentCycleIncome: number;
  totalLifetimeIncome: number;
  totalLifetimeExpenses: number;
  categoryTotals: CategoryTotal[];
  recentExpenses: ExpenseWithCategory[];
  dailyAverage: number;
  defaultSalary: number;
  currency: Currency;
  cycleStart: string;
  cycleEnd: string;
  dailyTotals: DailyTotal[];
}

export interface IncomeFormData {
  amount: number;
  description: string;
  date: string;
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
