import notifee, { AndroidImportance, EventType } from '@notifee/react-native';
import { GoldAlert } from '@/models/finance';

export const initializeNotifications = async () => {
  await notifee.createChannel({
    id: 'finance-alerts',
    name: 'Finance Alerts',
    importance: AndroidImportance.HIGH
  });

  notifee.onForegroundEvent(({ type, detail }) => {
    if (type === EventType.PRESS) {
      console.log('Notification press', detail.notification?.id);
    }
  });
};

export const notifyBudgetStatus = async (categoryName: string, percent: number) => {
  await notifee.displayNotification({
    title: `${categoryName} budget`,
    body: `You've used ${percent.toFixed(0)}% of this period's allocation.`,
    android: { channelId: 'finance-alerts' }
  });
};

export const notifyGoldAlert = async (alert: GoldAlert, price: number) => {
  await notifee.displayNotification({
    title: 'Gold price alert',
    body: `Rule ${alert.type} triggered at $${price.toFixed(2)}`,
    android: { channelId: 'finance-alerts' }
  });
};

export const notifySavingsMilestone = async (bucketName: string, percent: number) => {
  await notifee.displayNotification({
    title: `${bucketName} milestone`,
    body: `You've reached ${percent}% of your goal!`,
    android: { channelId: 'finance-alerts' }
  });
};
