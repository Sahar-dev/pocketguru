import { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { VictoryChart, VictoryLine, VictoryTheme } from 'victory-native';
import { Controller, useForm } from 'react-hook-form';
import { v4 as uuid } from 'uuid';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Card from '@/components/layout/Card';
import { useTheme } from '@/theme';
import { useGoldPrices } from '@/hooks/useGoldPrices';
import { GoldWatchRepository, PortfolioRepository } from '@/storage/repositories';

const brandCoral = '#E67A7A';
const brandMint = '#4ECDC4';

interface AlertForm {
  type: 'drop' | 'rise' | 'threshold';
  thresholdPercent?: number;
  thresholdPrice?: number;
}

type RangeOption = '7d' | '30d' | '90d';

const RANGE_OPTIONS: RangeOption[] = ['7d', '30d', '90d'];

const GoldTrackerScreen = () => {
  const { colors, resolved } = useTheme();
  const isDark = resolved === 'dark';
  const textPrimary = colors.textPrimary;
  const textSecondary = colors.textSecondary;
  const { latest, historical, alerts, createAlert, latestError, historicalError } = useGoldPrices();
  const [range, setRange] = useState<RangeOption>('30d');
  const [watchForm, setWatchForm] = useState({ label: '', direction: 'buy' as 'buy' | 'sell', price: '' });
  const [positionModalVisible, setPositionModalVisible] = useState(false);
  const [positionForm, setPositionForm] = useState({ quantity: '', price: '' });
  const { control, handleSubmit, watch } = useForm<AlertForm>({
    defaultValues: { type: 'drop', thresholdPercent: 5 }
  });

  const latestErrorMessage =
    latestError && latestError instanceof Error ? latestError.message : undefined;
  const historicalErrorMessage =
    historicalError && historicalError instanceof Error ? historicalError.message : undefined;

  const filteredHistory = useMemo(() => {
    if (!historical.length) return [];
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    return historical.slice(-days);
  }, [historical, range]);

  const volatility = useMemo(() => {
    if (filteredHistory.length === 0) return undefined;
    const mean = filteredHistory.reduce((sum, point) => sum + point.ask, 0) / filteredHistory.length;
    const variance =
      filteredHistory.reduce((sum, point) => sum + Math.pow(point.ask - mean, 2), 0) /
      filteredHistory.length;
    if (mean === 0) return undefined;
    return (Math.sqrt(variance) / mean) * 100;
  }, [filteredHistory]);

  const rangeDelta = useMemo(() => {
    if (filteredHistory.length < 2) return undefined;
    const first = filteredHistory[0].ask;
    const last = filteredHistory[filteredHistory.length - 1].ask;
    return ((last - first) / first) * 100;
  }, [filteredHistory]);

  const client = useQueryClient();
  const watchZones = useQuery({ queryKey: ['gold-watch-zones'], queryFn: GoldWatchRepository.list });
  const holdingsQuery = useQuery({ queryKey: ['portfolio'], queryFn: PortfolioRepository.list });

  const addWatchZone = useMutation({
    mutationFn: GoldWatchRepository.upsert,
    onSuccess: () => client.invalidateQueries({ queryKey: ['gold-watch-zones'] })
  });

  const deleteWatchZone = useMutation({
    mutationFn: GoldWatchRepository.remove,
    onSuccess: () => client.invalidateQueries({ queryKey: ['gold-watch-zones'] })
  });

  const addPosition = useMutation({
    mutationFn: PortfolioRepository.upsert,
    onSuccess: () => client.invalidateQueries({ queryKey: ['portfolio'] })
  });

  const handleSaveWatchZone = () => {
    const threshold = Number(watchForm.price);
    if (!watchForm.label.trim() || Number.isNaN(threshold)) return;
    addWatchZone.mutate({
      id: uuid(),
      label: watchForm.label.trim(),
      direction: watchForm.direction,
      thresholdPrice: threshold,
      notes: undefined,
      createdAt: new Date().toISOString()
    });
    setWatchForm({ label: '', direction: 'buy', price: '' });
  };

  const handleSavePosition = () => {
    const quantity = Number(positionForm.quantity);
    const price = Number(positionForm.price);
    if (Number.isNaN(quantity) || Number.isNaN(price) || quantity <= 0 || price <= 0) return;
    addPosition.mutate({
      id: uuid(),
      symbol: 'XAU',
      assetType: 'gold',
      quantity,
      costBasis: price,
      currentPrice: latest?.ask ?? price,
      goalAllocation: 0
    });
    setPositionForm({ quantity: '', price: '' });
    setPositionModalVisible(false);
  };

  const goldHoldings = useMemo(
    () => (holdingsQuery.data ?? []).filter(holding => holding.assetType === 'gold'),
    [holdingsQuery.data]
  );

  const totalOunces = goldHoldings.reduce((sum, holding) => sum + holding.quantity, 0);
  const averageCost =
    totalOunces > 0
      ? goldHoldings.reduce((sum, holding) => sum + holding.costBasis * holding.quantity, 0) /
      totalOunces
      : 0;
  const spotPrice = latest?.ask;
  const marketValue =
    spotPrice && totalOunces > 0 ? totalOunces * spotPrice : undefined;
  const gain =
    marketValue !== undefined ? marketValue - totalOunces * averageCost : undefined;
  const formatPercent = (value?: number) =>
    Number.isFinite(value) ? `${(value as number).toFixed(2)}%` : '--';
  const gainColor =
    gain !== undefined ? (gain >= 0 ? brandMint : brandCoral) : colors.textSecondary;
  const gainLabel =
    gain !== undefined ? `${gain >= 0 ? '+' : '-'}$${Math.abs(gain).toFixed(0)}` : '--';

  const timeframeStats = useMemo(() => {
    if (filteredHistory.length === 0) {
      return { high: undefined as number | undefined, low: undefined as number | undefined };
    }
    return filteredHistory.reduce(
      (acc, point) => ({
        high: acc.high !== undefined ? Math.max(acc.high, point.ask) : point.ask,
        low: acc.low !== undefined ? Math.min(acc.low, point.ask) : point.ask
      }),
      { high: undefined as number | undefined, low: undefined as number | undefined }
    );
  }, [filteredHistory]);

  const activeZones = watchZones.data?.length ?? 0;
  const activeAlerts = alerts.filter(alert => alert.isActive).length;
  const lastPoint = filteredHistory.length ? filteredHistory[filteredHistory.length - 1] : undefined;
  const insights = useMemo(() => {
    const list: Array<{ icon: string; title: string; body: string; accent: string }> = [];
    if (rangeDelta !== undefined) {
      const direction = rangeDelta >= 0 ? 'up' : 'down';
      list.push({
        icon: rangeDelta >= 0 ? 'trending-up' : 'trending-down',
        title: 'Trend',
        body: `Gold is ${direction} ${Math.abs(rangeDelta).toFixed(1)}% over the selected window.`,
        accent: rangeDelta >= 0 ? '#34D399' : '#F87171'
      });
    } else {
      list.push({
        icon: 'timeline',
        title: 'Trend',
        body: 'Switch ranges to gather enough data for a short-term trend.',
        accent: textSecondary
      });
    }
    if (volatility !== undefined) {
      let descriptor = 'calm';
      if (volatility > 5 && volatility <= 10) descriptor = 'active';
      else if (volatility > 10) descriptor = 'volatile';
      list.push({
        icon: 'insights',
        title: 'Volatility',
        body: `Market looks ${descriptor} (${volatility.toFixed(1)}% σ).`,
        accent: '#FBBF24'
      });
    }
    if (gain !== undefined) {
      list.push({
        icon: gain >= 0 ? 'savings' : 'warning-amber',
        title: 'Portfolio',
        body: `Holdings are ${gain >= 0 ? 'up' : 'down'} ${gainLabel}.`,
        accent: gain >= 0 ? brandMint : brandCoral
      });
    }
    if (activeZones > 0 || activeAlerts > 0) {
      list.push({
        icon: 'notifications-active',
        title: 'Automation',
        body:
          activeZones > 0
            ? `${activeZones} watch ${activeZones === 1 ? 'zone' : 'zones'} ready.` +
            (activeAlerts ? ` ${activeAlerts} alert${activeAlerts === 1 ? '' : 's'} armed.` : '')
            : `${activeAlerts} active alert${activeAlerts === 1 ? '' : 's'} configured.`,
        accent: colors.accent
      });
    } else {
      list.push({
        icon: 'add-alert',
        title: 'Automation',
        body: 'Set watch zones or alerts to be reminded near your buy or sell levels.',
        accent: textSecondary
      });
    }
    return list;
  }, [rangeDelta, volatility, gain, gainLabel, activeZones, activeAlerts, textSecondary, colors.accent, brandMint, brandCoral]);

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Card tone="highlight" style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <View>
              <Text style={styles.heroLabel}>Spot price</Text>
              <Text style={styles.heroValue}>
                {latest ? `$${latest.ask.toFixed(2)}` : '--'}
              </Text>
              {latest ? (
                <Text style={styles.heroMeta}>
                  Bid ${latest.bid.toFixed(2)} | {latest.currency}
                </Text>
              ) : latestErrorMessage ? (
                <Text style={[styles.heroMeta, { color: colors.error }]}>{latestErrorMessage}</Text>
              ) : (
                <Text style={[styles.heroMeta, { color: colors.textSecondary }]}>
                  Waiting for live pricing...
                </Text>
              )}
            </View>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: brandCoral }]}
              onPress={() => setPositionModalVisible(true)}
              activeOpacity={0.85}
            >
              <MaterialIcons name="add" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <View style={styles.heroStats}>
            <View style={styles.statBlock}>
              <Text style={styles.heroStatLabel}>Range change</Text>
              <Text style={styles.heroStatValue}>{formatPercent(rangeDelta)}</Text>
            </View>
            <View style={styles.statBlock}>
              <Text style={styles.heroStatLabel}>Volatility</Text>
              <Text style={styles.heroStatValue}>{formatPercent(volatility)}</Text>
            </View>
            <View style={styles.statBlock}>
              <Text style={styles.heroStatLabel}>Holdings value</Text>
              <Text style={styles.heroStatValue}>
                {marketValue !== undefined ? `$${marketValue.toFixed(0)}` : '--'}
              </Text>
            </View>
          </View>
        </Card>

        <Card>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
            Market insights
          </Text>
          {insights.map((insight, idx) => (
            <View key={`${insight.title}-${idx}`} style={styles.insightRow}>
              <View style={[styles.insightIcon, { backgroundColor: `${insight.accent}20` }]}>
                <MaterialIcons name={insight.icon as any} size={18} color={insight.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.insightTitle, { color: textPrimary }]}>{insight.title}</Text>
                <Text style={[styles.caption, { color: textSecondary }]}>{insight.body}</Text>
              </View>
            </View>
          ))}
        </Card>

        <Card>
          <View style={styles.rangeRow}>
            {RANGE_OPTIONS.map(option => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.rangeChip,
                  {
                    backgroundColor: range === option ? colors.accent : 'transparent',
                    borderColor: range === option ? 'transparent' : colors.textSecondary
                  }
                ]}
                onPress={() => setRange(option)}
              >
                <Text
                  style={[
                    styles.rangeChipText,
                    { color: range === option ? '#0f1419' : colors.textSecondary }
                  ]}
                >
                  {option.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {historicalErrorMessage ? (
            <Text style={[styles.caption, { color: colors.error, marginTop: 8 }]}>
              {historicalErrorMessage}
            </Text>
          ) : filteredHistory.length > 1 ? (
            <VictoryChart
              height={220}
              theme={VictoryTheme.material}
              padding={{ top: 12, bottom: 32, left: 40, right: 12 }}
            >
              <VictoryLine
                data={filteredHistory.map(point => ({ x: new Date(point.timestamp), y: point.ask }))}
                style={{ data: { stroke: colors.accent, strokeWidth: 2 } }}
              />
            </VictoryChart>
          ) : (
            <Text style={[styles.caption, { color: colors.textSecondary, marginTop: 8 }]}>
              Waiting for history.
            </Text>
          )}
          <View style={styles.chartStats}>
            <View>
              <Text style={[styles.chartStatLabel, { color: colors.textSecondary }]}>High</Text>
              <Text style={[styles.chartStatValue, { color: textPrimary }]}>
                {timeframeStats.high ? `$${timeframeStats.high.toFixed(0)}` : '--'}
              </Text>
            </View>
            <View>
              <Text style={[styles.chartStatLabel, { color: colors.textSecondary }]}>Low</Text>
              <Text style={[styles.chartStatValue, { color: textPrimary }]}>
                {timeframeStats.low ? `$${timeframeStats.low.toFixed(0)}` : '--'}
              </Text>
            </View>
            <View>
              <Text style={[styles.chartStatLabel, { color: colors.textSecondary }]}>Last close</Text>
              <Text style={[styles.chartStatValue, { color: textPrimary }]}>
                {lastPoint ? `$${lastPoint.ask.toFixed(2)}` : '--'}
              </Text>
            </View>
          </View>
        </Card>

        <Card>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Price alerts</Text>
          <Text style={[styles.caption, { color: colors.textSecondary }]}>
            Drops track averages, rises track purchase price, threshold pins a hard level.
          </Text>
          <Controller
            name="type"
            control={control}
            render={({ field: { value, onChange } }) => (
              <View style={styles.toggleRow}>
                {['drop', 'rise', 'threshold'].map(option => (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.toggleChip,
                      {
                        backgroundColor: value === option ? colors.accent : 'transparent',
                        borderColor: colors.textSecondary
                      }
                    ]}
                    onPress={() => onChange(option as AlertForm['type'])}
                  >
                    <Text
                      style={[
                        styles.toggleText,
                        { color: value === option ? '#0f1419' : colors.textSecondary }
                      ]}
                    >
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          />
          {watch('type') === 'threshold' ? (
            <Controller
              name="thresholdPrice"
              control={control}
              render={({ field: { value, onChange } }) => (
                <TextInput
                  style={[styles.input, { borderColor: colors.textSecondary, color: textPrimary }]}
                  placeholder="Trigger price"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="numeric"
                  value={value?.toString() ?? ''}
                  onChangeText={text => onChange(Number(text))}
                />
              )}
            />
          ) : (
            <Controller
              name="thresholdPercent"
              control={control}
              render={({ field: { value, onChange } }) => (
                <TextInput
                  style={[styles.input, { borderColor: colors.textSecondary, color: textPrimary }]}
                  placeholder="Percent change"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="numeric"
                  value={value?.toString() ?? ''}
                  onChangeText={text => onChange(Number(text))}
                />
              )}
            />
          )}
          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: colors.accent }]}
            onPress={handleSubmit(values =>
              createAlert({
                id: uuid(),
                isActive: true,
                lastTriggeredAt: undefined,
                averageWindowDays: 21,
                purchasePrice: latest?.ask,
                ...values
              })
            )}
          >
            <Text style={[styles.primaryButtonText, { color: '#0f1419' }]}>Save alert</Text>
          </TouchableOpacity>
        </Card>

        <Card>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Watch zones</Text>
          <View style={styles.toggleRow}>
            {['buy', 'sell'].map(direction => (
              <TouchableOpacity
                key={direction}
                style={[
                  styles.toggleChip,
                  {
                    backgroundColor: watchForm.direction === direction ? colors.accent : 'transparent',
                    borderColor: colors.textSecondary
                  }
                ]}
                onPress={() => setWatchForm(prev => ({ ...prev, direction: direction as 'buy' | 'sell' }))}
              >
                <Text
                  style={[
                    styles.toggleText,
                    { color: watchForm.direction === direction ? '#0f1419' : colors.textSecondary }
                  ]}
                >
                  {direction}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={[styles.input, { borderColor: colors.textSecondary, color: textPrimary }]}
            placeholder="Label (e.g. accumulate)"
            placeholderTextColor={colors.textSecondary}
            value={watchForm.label}
            onChangeText={text => setWatchForm(prev => ({ ...prev, label: text }))}
          />
          <TextInput
            style={[styles.input, { borderColor: colors.textSecondary, color: textPrimary }]}
            placeholder="Target price"
            placeholderTextColor={colors.textSecondary}
            keyboardType="numeric"
            value={watchForm.price}
            onChangeText={text => setWatchForm(prev => ({ ...prev, price: text }))}
          />
          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: colors.surface }]}
            onPress={handleSaveWatchZone}
          >
            <Text style={[styles.primaryButtonText, { color: textPrimary }]}>Save zone</Text>
          </TouchableOpacity>
          {watchZones.data?.map(zone => (
            <View key={zone.id} style={styles.zoneRow}>
              <View>
                <Text style={[styles.caption, { color: textPrimary }]}>
                  {zone.direction === 'buy' ? 'Buy zone' : 'Sell zone'} · {zone.label}
                </Text>
                <Text style={[styles.caption, { color: colors.textSecondary }]}>
                  Threshold ${zone.thresholdPrice.toFixed(2)}
                </Text>
              </View>
              <TouchableOpacity onPress={() => deleteWatchZone.mutate(zone.id)}>
                <Text style={{ color: colors.error }}>Remove</Text>
              </TouchableOpacity>
            </View>
          ))}
          {watchZones.data?.length === 0 ? (
            <Text style={[styles.caption, { color: colors.textSecondary, marginTop: 8 }]}>
              Add a zone to highlight your preferred buy or sell window.
            </Text>
          ) : null}
        </Card>

        <Card>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Your bullion</Text>
          {goldHoldings.length === 0 ? (
            <Text style={[styles.caption, { color: colors.textSecondary }]}>
              Log a purchase to start tracking ounces and cost basis.
            </Text>
          ) : (
            <>
              <View style={styles.portfolioSummary}>
                <View>
                  <Text style={[styles.portfolioLabel, { color: colors.textSecondary }]}>
                    Total ounces
                  </Text>
                  <Text style={[styles.portfolioValue, { color: textPrimary }]}>
                    {totalOunces.toFixed(2)}
                  </Text>
                </View>
                <View>
                  <Text style={[styles.portfolioLabel, { color: colors.textSecondary }]}>
                    Average cost
                  </Text>
                  <Text style={[styles.portfolioValue, { color: textPrimary }]}>
                    ${averageCost.toFixed(2)}
                  </Text>
                </View>
                <View>
                  <Text style={[styles.portfolioLabel, { color: colors.textSecondary }]}>
                    Gain / loss
                  </Text>
                  <Text style={[styles.portfolioValue, { color: gainColor }]}>{gainLabel}</Text>
                </View>
              </View>
              {goldHoldings.map(holding => (
                <View
                  key={holding.id}
                  style={[
                    styles.positionRow,
                    { borderColor: isDark ? '#2F3645' : '#E5E7EF' }
                  ]}
                >
                  <View>
                    <Text style={[styles.positionTitle, { color: textPrimary }]}>
                      {holding.quantity.toFixed(2)} oz
                    </Text>
                    <Text style={[styles.caption, { color: colors.textSecondary }]}>
                      Cost ${holding.costBasis.toFixed(2)} / oz
                    </Text>
                  </View>
                  <Text style={[styles.positionValue, { color: textPrimary }]}>
                    ${((latest?.ask ?? holding.currentPrice) * holding.quantity).toFixed(0)}
                  </Text>
                </View>
              ))}
            </>
          )}
        </Card>

        <Text
          style={[
            styles.caption,
            { color: colors.textSecondary, textAlign: 'center', marginTop: 12 }
          ]}
        >
          This dashboard is informational only, not financial advice.
        </Text>
      </ScrollView>

      <Modal
        transparent
        animationType="slide"
        visible={positionModalVisible}
        onRequestClose={() => setPositionModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: textPrimary }]}>Log gold purchase</Text>
              <TouchableOpacity
                style={[styles.closeBtn, { backgroundColor: isDark ? '#111827' : '#EEF2FF' }]}
                onPress={() => setPositionModalVisible(false)}
              >
                <MaterialIcons name="close" size={18} color={textSecondary} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.input, { borderColor: colors.textSecondary, color: textPrimary }]}
              placeholder="Ounces purchased"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numeric"
              value={positionForm.quantity}
              onChangeText={text => setPositionForm(prev => ({ ...prev, quantity: text }))}
            />
            <TextInput
              style={[styles.input, { borderColor: colors.textSecondary, color: textPrimary }]}
              placeholder="Price per ounce"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numeric"
              value={positionForm.price}
              onChangeText={text => setPositionForm(prev => ({ ...prev, price: text }))}
            />
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: colors.accent }]}
              onPress={handleSavePosition}
            >
              <Text style={[styles.primaryButtonText, { color: '#0f1419' }]}>Save position</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 140, gap: 16 },
  heroCard: { borderRadius: 26, padding: 20 },
  heroHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroLabel: { color: '#cbd9ff', textTransform: 'uppercase', letterSpacing: 1, fontSize: 12 },
  heroValue: { color: '#fff', fontSize: 40, fontWeight: '700', marginTop: 8 },
  heroMeta: { color: '#e0e8ff', marginTop: 4 },
  heroStats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  statBlock: { flex: 1 },
  heroStatLabel: { color: '#cbd9ff', fontSize: 12 },
  heroStatValue: { color: '#fff', fontSize: 18, fontWeight: '600', marginTop: 4 },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center'
  },
  sectionLabel: { fontSize: 13, textTransform: 'uppercase', marginBottom: 8 },
  caption: { fontSize: 13, marginTop: 4 },
  insightRow: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 8,
    alignItems: 'center'
  },
  insightIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center'
  },
  insightTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2
  },
  rangeRow: { flexDirection: 'row', marginTop: 12 },
  rangeChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    marginRight: 8,
    borderWidth: 1
  },
  rangeChipText: { fontWeight: '600', fontSize: 12 },
  toggleRow: { flexDirection: 'row', marginTop: 12 },
  toggleChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8
  },
  toggleText: { fontSize: 12, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 12 },
  primaryButton: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 12 },
  primaryButtonText: { fontWeight: '700' },
  chartStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12
  },
  chartStatLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6
  },
  chartStatValue: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4
  },
  zoneRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  portfolioSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 12
  },
  portfolioLabel: { fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6 },
  portfolioValue: { fontSize: 18, fontWeight: '700', marginTop: 4 },
  positionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1
  },
  positionTitle: { fontSize: 15, fontWeight: '600' },
  positionValue: { fontSize: 16, fontWeight: '700' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end'
  },
  modalContent: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    gap: 12
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700'
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center'
  }
});

export default GoldTrackerScreen;