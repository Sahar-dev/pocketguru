import { useMemo } from 'react';
import { EmergencyFundPlan, FINANCIAL_RULES } from '@/models/finance';

export const useEmergencyFund = (avgMonthlyExpense: number): EmergencyFundPlan => {
  return useMemo(() => {
    const recommendedMin = avgMonthlyExpense * FINANCIAL_RULES.emergencyMonthsMin;
    const recommendedMax = avgMonthlyExpense * FINANCIAL_RULES.emergencyMonthsMax;
    return {
      id: 'emergency-plan',
      monthlyExpenses: avgMonthlyExpense,
      recommendedMin,
      recommendedMax,
      monthsCovered: avgMonthlyExpense ? recommendedMin / avgMonthlyExpense : 0
    };
  }, [avgMonthlyExpense]);
};
