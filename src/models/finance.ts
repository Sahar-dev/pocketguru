import { v4 as uuid } from 'uuid';

export type AllocationType = 'needs' | 'wants' | 'savings';
export type BudgetCadence = 'monthly' | 'yearly';
export type IncomeCadence = 'monthly' | 'biweekly' | 'weekly' | 'irregular';

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  allocationType: AllocationType;
  defaultLimit: number;
}

export interface Budget {
  id: string;
  categoryId: string;
  cadence: BudgetCadence;
  limit: number;
  spent: number;
  rolloverEnabled: boolean;
  rolloverAmount: number;
  periodStart: string;
  periodEnd: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecurrenceRule {
  frequency: 'daily' | 'weekly' | 'monthly';
  interval: number;
  dayOfMonth?: number;
}

export interface LocationPoint {
  latitude: number;
  longitude: number;
  placeName?: string;
}

export interface Expense {
  id: string;
  categoryId: string;
  amount: number;
  merchant: string;
  notes?: string;
  occurredAt: string;
  location?: LocationPoint;
  receiptUri?: string;
  ocrText?: string;
  isRecurring: boolean;
  recurrenceRule?: RecurrenceRule;
  createdAt: string;
}

export interface SavingsBucket {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  dueDate?: string;
  milestonePercents: number[];
}

export interface EmergencyFundPlan {
  id: string;
  monthlyExpenses: number;
  recommendedMin: number;
  recommendedMax: number;
  monthsCovered: number;
}

export interface PortfolioHolding {
  id: string;
  symbol: string;
  assetType: 'gold' | 'equity' | 'cash';
  quantity: number;
  costBasis: number;
  currentPrice: number;
  goalAllocation: number;
}

export interface GoldPricePoint {
  timestamp: string;
  ask: number;
  bid: number;
  currency: string;
}

export interface GoldAlert {
  id: string;
  type: 'drop' | 'rise' | 'threshold';
  thresholdPercent?: number;
  thresholdPrice?: number;
  averageWindowDays?: number;
  purchasePrice?: number;
  isActive: boolean;
  lastTriggeredAt?: string;
}

export interface NotificationPreferences {
  enableBudgetAlerts: boolean;
  enableGoldAlerts: boolean;
  enableSavingsMilestones: boolean;
}

export interface DashboardMetrics {
  netWorth: number;
  savingsRate: number;
  monthlySpend: number;
  monthlyIncome: number;
  monthlySurplus: number;
  expenseToIncomeRatio: number;
  topExpenseCategories: string[];
  emergencyFundStatus: EmergencyFundPlan;
  portfolioValue: number;
}

export type IncomeType = 'primary' | 'freelance' | 'bonus' | 'other';

export interface IncomeSource {
  id: string;
  name: string;
  type: IncomeType;
  amount: number;
  cadence: IncomeCadence;
  lastPaidAt?: string;
  notes?: string;
  createdAt: string;
}

export interface GoldWatchZone {
  id: string;
  label: string;
  direction: 'buy' | 'sell';
  thresholdPrice: number;
  notes?: string;
  createdAt: string;
}

export const FINANCIAL_RULES = {
  fiftyThirtyTwenty: { needs: 0.5, wants: 0.3, savings: 0.2 },
  emergencyMonthsMin: 3,
  emergencyMonthsMax: 6
};

export const createBudget = (category: Category, cadence: BudgetCadence): Budget => {
  const start = new Date();
  const end = new Date(start);
  if (cadence === 'monthly') {
    end.setMonth(end.getMonth() + 1);
  } else {
    end.setFullYear(end.getFullYear() + 1);
  }

  return {
    id: uuid(),
    categoryId: category.id,
    cadence,
    limit: category.defaultLimit,
    spent: 0,
    rolloverEnabled: true,
    rolloverAmount: 0,
    periodStart: start.toISOString(),
    periodEnd: end.toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
};
