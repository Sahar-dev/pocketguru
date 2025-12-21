import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchHistoricalGoldPrices, fetchLatestGoldPrice, evaluateAlerts } from '@/services/goldApi';
import { AlertRepository } from '@/storage/repositories';
import { notifyGoldAlert } from '@/services/notificationService';

export const useGoldPrices = (currency = 'USD') => {
  const client = useQueryClient();
  const historical = useQuery({
    queryKey: ['gold-history', currency],
    queryFn: () => fetchHistoricalGoldPrices(120, currency)
  });

  const latest = useQuery({
    queryKey: ['gold-latest', currency],
    queryFn: () => fetchLatestGoldPrice(currency),
    refetchInterval: 5 * 60 * 1000
  });

  const createAlert = useMutation({
    mutationFn: AlertRepository.upsert,
    onSuccess: () => client.invalidateQueries({ queryKey: ['gold-alerts'] })
  });

  const alerts = useQuery({
    queryKey: ['gold-alerts'],
    queryFn: AlertRepository.list,
    enabled: latest.isSuccess && historical.isSuccess,
    gcTime: 0
  });

  useEffect(() => {
    if (!alerts.data || !latest.data || !historical.data) return;
    const triggered = evaluateAlerts(alerts.data, latest.data, historical.data);
    triggered.forEach(alert => notifyGoldAlert(alert, latest.data.ask));
  }, [alerts.data, latest.data, historical.data]);

  return {
    latest: latest.data,
    historical: historical.data ?? [],
    alerts: alerts.data ?? [],
    createAlert: createAlert.mutateAsync,
    isLoading: latest.isLoading || historical.isLoading,
    latestError: latest.error,
    historicalError: historical.error
  };
};
