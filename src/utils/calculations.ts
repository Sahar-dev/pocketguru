import { Budget, Expense, PortfolioHolding, SavingsBucket } from '@/models/finance';

export const calculateNetWorth = (holdings: PortfolioHolding[], savings: SavingsBucket[]) => {
  const portfolioValue = holdings.reduce((sum, holding) => sum + holding.quantity * holding.currentPrice, 0);
  const savingsValue = savings.reduce((sum, bucket) => sum + bucket.currentAmount, 0);
  return portfolioValue + savingsValue;
};

export const calculateSavingsRate = (savings: SavingsBucket[], expenses: Expense[]) => {
  const monthlySavings = savings.reduce((sum, bucket) => sum + bucket.currentAmount, 0);
  const monthlySpend = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  if (!monthlySpend) return 0;
  return (monthlySavings / (monthlySavings + monthlySpend)) * 100;
};

export const calculateBudgetProgress = (budget: Budget) => {
  const total = budget.limit + (budget.rolloverEnabled ? budget.rolloverAmount : 0);
  if (total === 0) return 0;
  return (budget.spent / total) * 100;
};

export const getTopExpenseCategories = (expenses: Expense[], limit = 3) => {
  const map: Record<string, number> = {};
  expenses.forEach(expense => {
    map[expense.categoryId] = (map[expense.categoryId] ?? 0) + expense.amount;
  });
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([categoryId]) => categoryId);
};

export const calculateRecurringExpenseShare = (expenses: Expense[]) => {
  if (expenses.length === 0) return 0;
  const recurring = expenses.filter(expense => expense.isRecurring).reduce((sum, exp) => sum + exp.amount, 0);
  const total = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  return total === 0 ? 0 : (recurring / total) * 100;
};
