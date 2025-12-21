import { CORE_CATEGORIES } from '@/data/categories';
import { createBudget } from '@/models/finance';
import { BudgetRepository } from './repositories';

export const seedInitialData = async () => {
  try {
    const existing = await BudgetRepository.list();
    if (existing.length > 0) {
      return;
    }

    for (const category of CORE_CATEGORIES) {
      const budget = createBudget(category, 'monthly');
      await BudgetRepository.upsert(budget);
    }
  } catch (error) {
    console.error('Failed to seed initial data', error);
    throw error;
  }
};
