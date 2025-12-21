import { useMemo } from 'react';
import { useBudgets } from './useBudgets';
import { useExpenses } from './useExpenses';
import { useSavings } from './useSavings';
import { useEmergencyFund } from './useEmergencyFund';
import { useIncomeSources } from './useIncomeSources';
import { useQuery } from '@tanstack/react-query';
import { PortfolioRepository } from '@/storage/repositories';
import { calculateNetWorth, calculateSavingsRate, getTopExpenseCategories, calculateRecurringExpenseShare } from '@/utils/calculations';

export const useFinanceMetrics = () => {
  const { budgets } = useBudgets();
  const { expenses } = useExpenses();
  const { buckets } = useSavings();
  const { incomes, monthlyIncome, mainIncomeShare } = useIncomeSources();
  const holdingsQuery = useQuery({ queryKey: ['portfolio'], queryFn: PortfolioRepository.list });

  const monthlySpend = useMemo(() => expenses.reduce((sum, expense) => sum + expense.amount, 0), [expenses]);
  const emergencyPlan = useEmergencyFund(monthlySpend / 3 || 0);

  const netWorth = useMemo(() => calculateNetWorth(holdingsQuery.data ?? [], buckets), [holdingsQuery.data, buckets]);
  const savingsRate = useMemo(() => calculateSavingsRate(buckets, expenses), [buckets, expenses]);
  const monthlySurplus = useMemo(() => monthlyIncome - monthlySpend, [monthlyIncome, monthlySpend]);
  const expenseToIncomeRatio = useMemo(() => {
    if (!monthlyIncome) return 0;
    return (monthlySpend / monthlyIncome) * 100;
  }, [monthlyIncome, monthlySpend]);
  const topCategories = useMemo(() => getTopExpenseCategories(expenses), [expenses]);
  const recurringShare = useMemo(() => calculateRecurringExpenseShare(expenses), [expenses]);

  return {
    budgets,
    expenses,
    buckets,
    holdings: holdingsQuery.data ?? [],
    netWorth,
    savingsRate,
    monthlySpend,
    emergencyPlan,
    monthlyIncome,
    monthlySurplus,
    expenseToIncomeRatio,
    topCategories,
    recurringShare,
    incomes,
    mainIncomeShare
  };
};
