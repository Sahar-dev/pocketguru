import AsyncStorage from '@react-native-async-storage/async-storage';
import { NotificationPreferences } from '@/models/finance';

const PREFS_KEY = 'finance-preferences';

export interface PreferencesPayload {
  currency: string;
  theme: 'system' | 'light' | 'dark';
  notifications: NotificationPreferences;
}

const DEFAULT_PREFS: PreferencesPayload = {
  currency: 'USD',
  theme: 'system',
  notifications: {
    enableBudgetAlerts: true,
    enableGoldAlerts: true,
    enableSavingsMilestones: true
  }
};

export const loadPreferences = async (): Promise<PreferencesPayload> => {
  const stored = await AsyncStorage.getItem(PREFS_KEY);
  if (!stored) {
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(DEFAULT_PREFS));
    return DEFAULT_PREFS;
  }
  return { ...DEFAULT_PREFS, ...JSON.parse(stored) };
};

export const savePreferences = async (payload: PreferencesPayload) => {
  await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(payload));
  return payload;
};
