import axios from 'axios';
import Config from 'react-native-config';
import dayjs from 'dayjs';
import { GoldAlert, GoldPricePoint } from '@/models/finance';

const ensureGoldConfig = () => {
  if (!Config.GOLD_API_KEY || !Config.GOLD_API_BASE_URL) {
    throw new Error(
      'Missing Gold API configuration. Set GOLD_API_KEY and GOLD_API_BASE_URL in your .env then rebuild the app.'
    );
  }
};

const createClient = () => {
  ensureGoldConfig();
  return axios.create({
    baseURL: Config.GOLD_API_BASE_URL,
    headers: { 'x-access-token': Config.GOLD_API_KEY }
  });
};

const handleGoldApiError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const message =
      (error.response?.data as { message?: string })?.message ??
      error.message ??
      'Unknown error';
    throw new Error(`Gold API request failed${status ? ` (${status})` : ''}: ${message}`);
  }
  throw error;
};

export const fetchLatestGoldPrice = async (
  currency = Config.DEFAULT_CURRENCY ?? 'USD'
): Promise<GoldPricePoint> => {
  const client = createClient();
  try {
    const { data } = await client.get(`/XAU/${currency}`);
    return {
      timestamp: data.timestamp,
      ask: Number(data.ask),
      bid: Number(data.bid),
      currency
    };
  } catch (error) {
    handleGoldApiError(error);
    throw error;
  }
};

export const fetchHistoricalGoldPrices = async (
  days = 30,
  currency = Config.DEFAULT_CURRENCY ?? 'USD'
) => {
  const client = createClient();
  const today = dayjs();
  const maxPoints = 14;
  const step = Math.max(1, Math.floor(days / maxPoints));
  const offsets: number[] = [];
  for (let offset = days - 1; offset > 0; offset -= step) {
    offsets.push(offset);
  }
  offsets.push(0);

  const settled = await Promise.allSettled(
    offsets.map(offset => {
      const date = today.subtract(offset, 'day');
      return client
        .get(`/XAU/${currency}/${date.format('YYYY-MM-DD')}`)
        .then(({ data }) => ({ data, date }));
    })
  );

  const points: GoldPricePoint[] = [];
  settled.forEach(result => {
    if (result.status !== 'fulfilled') return;
    const { data, date } = result.value;
    const ask = Number(data.price ?? data.ask ?? data.prev_close_price);
    const bid = Number(data.bid ?? data.price ?? data.prev_close_price);
    if (!Number.isFinite(ask)) return;
    const epochCandidate =
      typeof data.timestamp === 'number'
        ? data.timestamp
        : Number(data.timestamp) || date.valueOf();
    points.push({
      timestamp: new Date(epochCandidate).toISOString(),
      ask,
      bid: Number.isFinite(bid) ? bid : ask,
      currency
    });
  });

  if (!points.length) {
    throw new Error('Gold API did not return any historical data.');
  }

  return points.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
};

export const evaluateAlerts = (
  alerts: GoldAlert[],
  latest: GoldPricePoint,
  historical: GoldPricePoint[]
): GoldAlert[] => {
  const average = historical.length
    ? historical.reduce((sum, point) => sum + point.ask, 0) / historical.length
    : latest.ask;

  return alerts.filter(alert => {
    if (!alert.isActive) return false;
    if (alert.type === 'threshold' && alert.thresholdPrice) {
      return latest.ask >= alert.thresholdPrice;
    }
    if (alert.type === 'drop' && alert.thresholdPercent) {
      return latest.ask <= average * (1 - alert.thresholdPercent / 100);
    }
    if (alert.type === 'rise' && alert.thresholdPercent && alert.purchasePrice) {
      return latest.ask >= alert.purchasePrice * (1 + alert.thresholdPercent / 100);
    }
    return false;
  });
};
