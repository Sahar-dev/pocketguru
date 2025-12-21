import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Budget } from '@/models/finance';
import { BudgetRepository } from '@/storage/repositories';
import { calculateBudgetProgress } from '@/utils/calculations';
import { notifyBudgetStatus } from '@/services/notificationService';

export const useBudgets = () => {
  const client = useQueryClient();
  const budgetsQuery = useQuery({ queryKey: ['budgets'], queryFn: BudgetRepository.list });

  const saveBudget = useMutation({
    mutationFn: (budget: Budget) => BudgetRepository.upsert(budget),
    onSuccess: () => client.invalidateQueries({ queryKey: ['budgets'] })
  });

  const allocateSpend = useMutation({
    mutationFn: ({ budgetId, amount }: { budgetId: string; amount: number }) =>
      BudgetRepository.allocateSpend(budgetId, amount),
    onSuccess: (_data, variables) => {
      client.invalidateQueries({ queryKey: ['budgets'] });
      const target = budgetsQuery.data?.find(b => b.id === variables.budgetId);
      if (target) {
        const percent = calculateBudgetProgress(target);
        if (percent >= 90) notifyBudgetStatus(target.categoryId, percent);
      }
    }
  });

  return {
    budgets: budgetsQuery.data ?? [],
    isLoading: budgetsQuery.isLoading,
    saveBudget: saveBudget.mutateAsync,
    allocateSpend: allocateSpend.mutateAsync
  };
};
