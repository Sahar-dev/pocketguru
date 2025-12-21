import BackgroundFetch from 'react-native-background-fetch';
import { fetchHistoricalGoldPrices, fetchLatestGoldPrice, evaluateAlerts } from './goldApi';
import { AlertRepository } from '@/storage/repositories';
import { notifyGoldAlert } from './notificationService';

export const setupBackgroundPriceChecks = async () => {
  await BackgroundFetch.configure(
    { minimumFetchInterval: 15, stopOnTerminate: false, enableHeadless: true },
    async fetchedTaskId => {
      await runGoldAlertCheck();
      BackgroundFetch.finish(fetchedTaskId);
    },
    error => console.warn('BackgroundFetch failed to configure', error)
  );

  await BackgroundFetch.start();
};

const runGoldAlertCheck = async () => {
  try {
    const [latest, historical, alerts] = await Promise.all([
      fetchLatestGoldPrice(),
      fetchHistoricalGoldPrices(45),
      AlertRepository.list()
    ]);
    const triggered = evaluateAlerts(alerts, latest, historical);
    triggered.forEach(alert => notifyGoldAlert(alert, latest.ask));
  } catch (error) {
    console.warn('Gold alert check failed', error);
  }
};
