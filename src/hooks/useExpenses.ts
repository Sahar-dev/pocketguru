import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Expense } from '@/models/finance';
import { ExpenseRepository } from '@/storage/repositories';
import { grabCurrentLocation } from '@/services/locationService';
import { captureReceiptWithOcr } from '@/services/ocrService';

type ExpenseInput = Omit<Expense, 'createdAt' | 'location' | 'receiptUri' | 'ocrText'> &
  Partial<Pick<Expense, 'location' | 'receiptUri' | 'ocrText'>> & {
    attachReceipt?: boolean;
    captureLocation?: boolean;
  };

export const useExpenses = () => {
  const client = useQueryClient();
  const expensesQuery = useQuery({ queryKey: ['expenses'], queryFn: () => ExpenseRepository.list() });

  const addExpense = useMutation({
    mutationFn: async ({ attachReceipt = false, captureLocation = false, ...payload }: ExpenseInput) => {
      const location = payload.location ?? (captureLocation ? await grabCurrentLocation() : undefined);
      const receipt = attachReceipt ? await captureReceiptWithOcr() : undefined;
      const expense: Expense = {
        id: payload.id,
        categoryId: payload.categoryId,
        amount: payload.amount,
        merchant: payload.merchant,
        notes: payload.notes,
        occurredAt: payload.occurredAt,
        location,
        receiptUri: payload.receiptUri ?? receipt?.uri,
        ocrText: payload.ocrText ?? receipt?.text,
        isRecurring: payload.isRecurring,
        recurrenceRule: payload.recurrenceRule,
        createdAt: new Date().toISOString()
      };
      await ExpenseRepository.create(expense);
      return expense;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['expenses'] })
  });

  return {
    expenses: expensesQuery.data ?? [],
    isLoading: expensesQuery.isLoading,
    addExpense: addExpense.mutateAsync
  };
};
