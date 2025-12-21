import { PropsWithChildren, createContext, useContext } from 'react';
import { useFinanceMetrics } from '@/hooks/useFinanceMetrics';

const FinanceContext = createContext<ReturnType<typeof useFinanceMetrics> | null>(null);

export const FinanceProvider = ({ children }: PropsWithChildren) => {
  const value = useFinanceMetrics();
  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
};

export const useFinance = () => {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
};
