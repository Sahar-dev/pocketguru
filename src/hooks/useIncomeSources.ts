import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { v4 as uuid } from 'uuid';
import { IncomeRepository } from '@/storage/repositories';
import { IncomeSource, IncomeCadence } from '@/models/finance';

const cadenceFactor: Record<IncomeCadence, number> = {
  monthly: 1,
  biweekly: 26 / 12,
  weekly: 52 / 12,
  irregular: 1
};

const normalizeIncome = (income: IncomeSource) => income.amount * (cadenceFactor[income.cadence] ?? 1);

export const useIncomeSources = () => {
  const client = useQueryClient();
  const incomeQuery = useQuery({ queryKey: ['income-sources'], queryFn: IncomeRepository.list });

  const upsertIncome = useMutation({
    mutationFn: (payload: Omit<IncomeSource, 'id' | 'createdAt'> & { id?: string; createdAt?: string }) => {
      const now = new Date().toISOString();
      const source: IncomeSource = {
        id: payload.id ?? uuid(),
        name: payload.name,
        type: payload.type,
        amount: payload.amount,
        cadence: payload.cadence,
        lastPaidAt: payload.lastPaidAt,
        notes: payload.notes,
        createdAt: payload.createdAt ?? now
      };
      return IncomeRepository.upsert(source);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['income-sources'] })
  });

  const removeIncome = useMutation({
    mutationFn: (id: string) => IncomeRepository.remove(id),
    onSuccess: () => client.invalidateQueries({ queryKey: ['income-sources'] })
  });

  const monthlyIncome = useMemo(() => {
    return (incomeQuery.data ?? []).reduce((sum, income) => sum + normalizeIncome(income), 0);
  }, [incomeQuery.data]);

  const mainIncomeShare = useMemo(() => {
    if (!incomeQuery.data || incomeQuery.data.length === 0) return 0;
    const primary = incomeQuery.data.find(source => source.type === 'primary');
    if (!primary) return 0;
    const primaryMonthly = normalizeIncome(primary);
    return monthlyIncome === 0 ? 0 : (primaryMonthly / monthlyIncome) * 100;
  }, [incomeQuery.data, monthlyIncome]);

  return {
    incomes: incomeQuery.data ?? [],
    monthlyIncome,
    mainIncomeShare,
    isLoading: incomeQuery.isLoading,
    upsertIncome: upsertIncome.mutateAsync,
    removeIncome: removeIncome.mutateAsync
  };
};
