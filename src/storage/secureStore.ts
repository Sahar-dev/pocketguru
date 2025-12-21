import EncryptedStorage from 'react-native-encrypted-storage';

const SECURE_KEY = 'finance-secure';

type Dictionary = Record<string, unknown>;

export const saveSecureItem = async <T>(field: string, value: T) => {
  const current = await EncryptedStorage.getItem(SECURE_KEY);
  const parsed: Dictionary = current ? JSON.parse(current) : {};
  parsed[field] = value;
  await EncryptedStorage.setItem(SECURE_KEY, JSON.stringify(parsed));
};

export const readSecureItem = async <T>(field: string): Promise<T | undefined> => {
  const current = await EncryptedStorage.getItem(SECURE_KEY);
  if (!current) return undefined;
  const parsed: Dictionary = JSON.parse(current);
  return parsed[field] as T | undefined;
};
