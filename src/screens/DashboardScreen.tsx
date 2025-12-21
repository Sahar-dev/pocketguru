import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useMemo, useState } from 'react';
import { NavigationProp, ParamListBase, useNavigation } from '@react-navigation/native';
import { VictoryChart, VictoryLine, VictoryAxis } from 'victory-native';
import FinancialTipsCarousel from '@/components/tips/FinancialTipsCarousel';
import { useFinance } from '@/providers/FinanceProvider';
import { useGoldPrices } from '@/hooks/useGoldPrices';
import { useTheme } from '@/theme';
import { useIncomeSources } from '@/hooks/useIncomeSources';
import { CORE_CATEGORIES } from '@/data/categories';
import { IncomeCadence } from '@/models/finance';
import { captureReceiptWithOcr } from '@/services/ocrService';
import Card from '@/components/layout/Card';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

const cadenceLabels: Record<IncomeCadence, string> = {
  monthly: 'Monthly',
  biweekly: 'Bi-weekly',
  weekly: 'Weekly',
  irregular: 'Irregular'
};

const DashboardScreen = () => {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { colors, resolved } = useTheme();
  const isDark = resolved === 'dark';
  const {
    netWorth,
    savingsRate,
    monthlySpend,
    emergencyPlan,
    buckets,
    budgets,
    monthlyIncome,
    monthlySurplus,
    expenses
  } = useFinance();
  const { latest, historical } = useGoldPrices();
  const { upsertIncome } = useIncomeSources();
  const [incomeModalVisible, setIncomeModalVisible] = useState(false);
  const [incomeDraft, setIncomeDraft] = useState({
    name: 'Primary job',
    amount: '',
    cadence: 'monthly',
    type: 'primary'
  });

  // Brand colors from logo
  const brandBlue = '#3B5998';
  const brandCoral = '#E67A7A';
  const brandGold = '#E6A64D';
  const brandMint = '#4ECDC4';
  const accentBg = isDark ? 'rgba(59, 89, 152, 0.15)' : '#F0F3FF';
  const coralBg = isDark ? 'rgba(230, 122, 122, 0.15)' : '#FFF0F5';
  const goldBg = isDark ? 'rgba(230, 166, 77, 0.15)' : '#FFF9F0';
  const mintBg = isDark ? 'rgba(78, 205, 196, 0.15)' : '#F0FFF9';
  const cardBg = isDark ? '#1F2937' : '#FFFFFF';
  const bgColor = isDark ? '#111827' : '#F8F9FC';
  const textPrimary = isDark ? '#F9FAFB' : '#1A1F36';
  const textSecondary = isDark ? '#9CA3AF' : '#8B93A7';
  const borderColor = isDark ? 'rgba(255,255,255,0.1)' : '#E8EBF2';

  const sanitize = (value: number | undefined | null) =>
    Number.isFinite(value) ? (value as number) : undefined;
  const safeMonthlyIncome = sanitize(monthlyIncome);
  const safeMonthlySpend = sanitize(monthlySpend);
  const safeMonthlySurplus = sanitize(monthlySurplus) ?? 0;
  const safeSavingsRate = Number.isFinite(savingsRate) ? savingsRate : undefined;
  const safeNetWorth = sanitize(netWorth);
  const formatCurrency = (
    value?: number,
    options?: { allowZero?: boolean; decimals?: number }
  ) => {
    if (!Number.isFinite(value)) {
      return '--';
    }
    const { allowZero = false, decimals = 0 } = options ?? {};
    if (!allowZero && Math.abs(value as number) < 0.01) {
      return '--';
    }
    const absolute = Math.abs(value as number);
    const formatted = absolute.toLocaleString(undefined, {
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals
    });
    const prefix = (value as number) < 0 ? '-$' : '$';
    return `${prefix}${formatted}`;
  };

  const categoryNameMap = useMemo(() => {
    const entries: Record<string, string> = {};
    CORE_CATEGORIES.forEach(category => {
      entries[category.id] = category.name;
    });
    budgets.forEach(budget => {
      if (!entries[budget.categoryId]) {
        entries[budget.categoryId] = budget.categoryId;
      }
    });
    return entries;
  }, [budgets]);

  const healthInsight = useMemo(() => {
    if (!safeMonthlyIncome) return 'Log income to unlock richer insights.';
    const ratio = safeMonthlyIncome === 0 ? 0 : safeMonthlySurplus / safeMonthlyIncome;
    if (ratio >= 0.15) return "You're running a comfortable surplus this month.";
    if (ratio >= -0.05) return 'Spending is steady, stay mindful.';
    return 'Cash flow is tight - review budgets to stay on track.';
  }, [safeMonthlyIncome, safeMonthlySurplus]);

  const topCategoryBreakdown = useMemo(() => {
    const totals: Record<string, number> = {};
    expenses.forEach(expense => {
      totals[expense.categoryId] = (totals[expense.categoryId] ?? 0) + expense.amount;
    });
    return Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([categoryId, amount]) => ({
        name: categoryNameMap[categoryId] ?? categoryId,
        amount,
        ratio: monthlySpend ? amount / monthlySpend : 0
      }));
  }, [expenses, categoryNameMap, monthlySpend]);

  const handleNav = (route: string) => navigation.navigate(route);

  const handleScanReceipt = async () => {
    try {
      const receipt = await captureReceiptWithOcr();
      if (!receipt) {
        Alert.alert('No receipt captured', 'Camera was closed before saving.');
        return;
      }
      const preview = (receipt.text ?? '').trim();
      const snippet = preview ? preview.slice(0, 100) : 'Receipt captured successfully';
      Alert.alert(
        'Receipt scanned!',
        snippet.length > 100 ? `${snippet}...` : snippet,
        [
          { text: 'Review', onPress: () => navigation.navigate('Expenses') },
          { text: 'OK', style: 'cancel' }
        ]
      );
    } catch (error) {
      Alert.alert('Camera unavailable', 'Please enable camera permissions.');
    }
  };

  const handleSaveIncome = () => {
    const amount = Number(incomeDraft.amount);
    if (Number.isNaN(amount) || amount <= 0) return;
    upsertIncome({
      name: incomeDraft.name,
      amount,
      cadence: incomeDraft.cadence as IncomeCadence,
      type: incomeDraft.type as any
    }).then(() => {
      setIncomeModalVisible(false);
      setIncomeDraft({ name: 'Primary job', amount: '', cadence: 'monthly', type: 'primary' });
    });
  };

  const quickActions = [
    {
      icon: 'add-circle-outline',
      label: 'Add Expense',
      color: brandBlue,
      bg: accentBg,
      onPress: () => handleNav('Expenses')
    },
    {
      icon: 'track-changes',
      label: 'Set Goal',
      color: brandCoral,
      bg: coralBg,
      onPress: () => handleNav('Savings')
    },
    {
      icon: 'receipt',
      label: 'Scan Receipt',
      color: brandGold,
      bg: goldBg,
      onPress: handleScanReceipt
    },
    {
      icon: 'attach-money',
      label: 'Add Income',
      color: brandMint,
      bg: mintBg,
      onPress: () => setIncomeModalVisible(true)
    }
  ];

  return (
    <>
      <ScrollView
        style={[styles.container, { backgroundColor: bgColor }]}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Modern Header */}
        <View style={[styles.header, { backgroundColor: cardBg, borderColor }]}>
          <View style={styles.headerTop}>
            <View>
              <Text style={[styles.headerSubtitle, { color: textSecondary }]}>
                Welcome back
              </Text>
              <Text style={[styles.headerTitle, { color: textPrimary }]}>
                Your Money
              </Text>
            </View>
            <TouchableOpacity style={[styles.notificationBtn, { backgroundColor: accentBg }]}>
              <MaterialIcons name="notifications-none" size={22} color={brandBlue} />
            </TouchableOpacity>
          </View>

          {/* Hero Balance Card */}
          <View style={[styles.heroCard, { backgroundColor: brandBlue }]}>
            <Text style={styles.heroLabel}>Net Worth</Text>
            <Text style={styles.heroValue}>{formatCurrency(safeNetWorth)}</Text>

            <View style={styles.heroStats}>
              <View style={styles.heroStat}>
                <Text style={styles.heroStatLabel}>Income</Text>
                <Text style={styles.heroStatValue}>{formatCurrency(safeMonthlyIncome)}</Text>
              </View>
              <View style={[styles.heroDivider, { backgroundColor: 'rgba(255,255,255,0.15)' }]} />
              <View style={styles.heroStat}>
                <Text style={styles.heroStatLabel}>Spending</Text>
                <Text style={styles.heroStatValue}>{formatCurrency(safeMonthlySpend)}</Text>
              </View>
              <View style={[styles.heroDivider, { backgroundColor: 'rgba(255,255,255,0.15)' }]} />
              <View style={styles.heroStat}>
                <Text style={styles.heroStatLabel}>Saved</Text>
                <Text style={[styles.heroStatValue, { color: brandMint }]}>
                  {formatCurrency(safeMonthlySurplus, { allowZero: true })}
                </Text>
              </View>
            </View>
          </View>

          {/* Quick Stats Row */}
          <View style={styles.quickStats}>
            <View style={[styles.quickStat, { backgroundColor: coralBg, borderColor: brandCoral + '20' }]}>
              <MaterialIcons name="savings" size={20} color={brandCoral} />
              <Text style={[styles.quickStatLabel, { color: textSecondary }]}>
                Savings Rate
              </Text>
              <Text style={[styles.quickStatValue, { color: brandCoral }]}>
                {safeSavingsRate !== undefined ? `${safeSavingsRate.toFixed(1)}%` : '--'}
              </Text>
            </View>
            <View style={[styles.quickStat, { backgroundColor: goldBg, borderColor: brandGold + '20' }]}>
              <MaterialIcons name="trending-up" size={20} color={brandGold} />
              <Text style={[styles.quickStatLabel, { color: textSecondary }]}>
                Gold/oz
              </Text>
              <Text style={[styles.quickStatValue, { color: brandGold }]}>
                {latest ? `$${latest.ask.toFixed(0)}` : '--'}
              </Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textPrimary }]}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            {quickActions.map((action, idx) => (
              <TouchableOpacity
                key={idx}
                style={[
                  styles.actionCard,
                  {
                    backgroundColor: action.bg,
                    borderColor: action.color + '20'
                  }
                ]}
                onPress={action.onPress}
                activeOpacity={0.7}
              >
                <View style={[styles.actionIcon, { backgroundColor: cardBg }]}>
                  <MaterialIcons name={action.icon} size={24} color={action.color} />
                </View>
                <Text style={[styles.actionLabel, { color: textPrimary }]}>
                  {action.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Top Spending */}
        <View style={[styles.card, { backgroundColor: cardBg }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: textPrimary }]}>Top Spending</Text>
            <TouchableOpacity onPress={() => handleNav('Expenses')}>
              <Text style={[styles.linkText, { color: brandBlue }]}>View All</Text>
            </TouchableOpacity>
          </View>

          {topCategoryBreakdown.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialIcons name="pie-chart" size={40} color={textSecondary} />
              <Text style={[styles.emptyText, { color: textSecondary }]}>
                No spending tracked yet
              </Text>
            </View>
          ) : (
            topCategoryBreakdown.map((category, idx) => {
              const colors = [brandBlue, brandCoral, brandGold];
              const backgrounds = [accentBg, coralBg, goldBg];
              const iconNames = ['restaurant', 'home', 'directions-car'] as const;
              const barColor = colors[idx % colors.length];
              const bgColor = backgrounds[idx % backgrounds.length];
              const iconName = iconNames[idx % iconNames.length];

              return (
                <View key={idx} style={styles.spendingItem}>
                  <View style={styles.spendingInfo}>
                    <View style={[styles.categoryIcon, { backgroundColor: bgColor }]}>
                      <MaterialIcons name={iconName} size={20} color={barColor} />
                    </View>
                    <View style={styles.spendingDetails}>
                      <Text style={[styles.spendingName, { color: textPrimary }]}>
                        {category.name}
                      </Text>
                      <Text style={[styles.spendingAmount, { color: textSecondary }]}>
                        ${category.amount.toFixed(0)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.spendingRight}>
                    <Text style={[styles.percentage, { color: barColor }]}>
                      {Math.round(category.ratio * 100)}%
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Emergency & Gold Cards */}
        <View style={styles.twinCards}>
          <View style={[styles.twinCard, { backgroundColor: cardBg }]}>
            <View style={[styles.twinIcon, { backgroundColor: mintBg }]}>
              <MaterialIcons name="shield" size={24} color={brandMint} />
            </View>
            <Text style={[styles.twinLabel, { color: textSecondary }]}>
              Emergency Fund
            </Text>
            <Text style={[styles.twinValue, { color: textPrimary }]}>
              {formatCurrency(emergencyPlan.recommendedMin)}
            </Text>
            <Text style={[styles.twinSubtitle, { color: brandMint }]}>
              {Number.isFinite(emergencyPlan.monthsCovered)
                ? `${emergencyPlan.monthsCovered.toFixed(1)} months`
                : '--'}
            </Text>
          </View>

          <View style={[styles.twinCard, { backgroundColor: cardBg }]}>
            <View style={[styles.twinIcon, { backgroundColor: goldBg }]}>
              <MaterialIcons name="trending-up" size={24} color={brandGold} />
            </View>
            <Text style={[styles.twinLabel, { color: textSecondary }]}>
              Gold Price
            </Text>
            <Text style={[styles.twinValue, { color: textPrimary }]}>
              {latest ? `$${latest.ask.toFixed(0)}/oz` : '--'}
            </Text>
            {historical.length > 0 && (
              <View style={styles.miniChart}>
                <VictoryChart
                  height={60}
                  padding={{ top: 5, bottom: 5, left: 5, right: 5 }}
                >
                  <VictoryLine
                    data={historical.slice(-7).map(point => ({
                      x: new Date(point.timestamp),
                      y: point.ask
                    }))}
                    style={{
                      data: { stroke: brandGold, strokeWidth: 2 }
                    }}
                  />
                  <VictoryAxis style={{ axis: { stroke: 'transparent' } }} />
                </VictoryChart>
              </View>
            )}
          </View>
        </View>

        {/* Smart Tip */}
        <View style={[styles.tipCard, { backgroundColor: brandBlue }]}>
          <View style={styles.tipIcon}>
            <MaterialIcons name="lightbulb" size={28} color="#FFD700" />
          </View>
          <View style={styles.tipContent}>
            <Text style={styles.tipTitle}>Smart Tip</Text>
            <Text style={styles.tipText}>{healthInsight}</Text>
          </View>
        </View>

        {/* Financial Tips Carousel */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: textPrimary }]}>
              Financial Tips
            </Text>
            <MaterialIcons name="auto-awesome" size={20} color={brandGold} />
          </View>
          <FinancialTipsCarousel />
        </View>
      </ScrollView>

      {/* Income Modal */}
      <Modal
        visible={incomeModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIncomeModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: cardBg }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: textPrimary }]}>
                Add Income Source
              </Text>
              <TouchableOpacity
                onPress={() => setIncomeModalVisible(false)}
                style={[styles.modalClose, { backgroundColor: accentBg }]}
              >
                <MaterialIcons name="close" size={24} color={textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: textPrimary }]}>Source Name</Text>
              <TextInput
                style={[styles.input, {
                  backgroundColor: bgColor,
                  borderColor,
                  color: textPrimary
                }]}
                placeholder="e.g., Salary, Freelance, Bonus"
                placeholderTextColor={textSecondary}
                value={incomeDraft.name}
                onChangeText={text => setIncomeDraft(prev => ({ ...prev, name: text }))}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: textPrimary }]}>Amount</Text>
              <TextInput
                style={[styles.input, {
                  backgroundColor: bgColor,
                  borderColor,
                  color: textPrimary
                }]}
                placeholder="0.00"
                placeholderTextColor={textSecondary}
                keyboardType="numeric"
                value={incomeDraft.amount}
                onChangeText={text => setIncomeDraft(prev => ({ ...prev, amount: text }))}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: textPrimary }]}>Frequency</Text>
              <View style={styles.cadenceGrid}>
                {Object.entries(cadenceLabels).map(([key, label]) => (
                  <TouchableOpacity
                    key={key}
                    style={[
                      styles.cadenceBtn,
                      {
                        backgroundColor: incomeDraft.cadence === key ? brandBlue : bgColor,
                        borderColor: incomeDraft.cadence === key ? brandBlue : borderColor
                      }
                    ]}
                    onPress={() => setIncomeDraft(prev => ({ ...prev, cadence: key }))}
                  >
                    <Text style={[
                      styles.cadenceBtnText,
                      { color: incomeDraft.cadence === key ? '#FFFFFF' : textPrimary }
                    ]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: brandBlue }]}
              onPress={handleSaveIncome}
              activeOpacity={0.8}
            >
              <Text style={styles.saveBtnText}>Save Income Source</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  contentContainer: {
    paddingBottom: 24
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    borderBottomWidth: 1,
    shadowColor: '#3B5998',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24
  },
  headerSubtitle: {
    fontSize: 14,
    marginBottom: 4,
    fontWeight: '500'
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5
  },
  notificationBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center'
  },
  heroCard: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 16
  },
  heroLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 8,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8
  },
  heroValue: {
    fontSize: 42,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 20,
    letterSpacing: -1
  },
  heroStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.15)'
  },
  heroStat: {
    flex: 1,
    alignItems: 'center'
  },
  heroDivider: {
    width: 1,
    alignSelf: 'stretch'
  },
  heroStatLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 4,
    fontWeight: '500'
  },
  heroStatValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF'
  },
  quickStats: {
    flexDirection: 'row',
    gap: 12
  },
  quickStat: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1
  },
  quickStatLabel: {
    fontSize: 12,
    marginTop: 8,
    marginBottom: 4,
    fontWeight: '600'
  },
  quickStatValue: {
    fontSize: 22,
    fontWeight: '800'
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 24
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12
  },
  actionCard: {
    flexBasis: '48%',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center'
  },
  card: {
    marginHorizontal: 20,
    marginTop: 24,
    borderRadius: 24,
    padding: 20,
    shadowColor: '#3B5998',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600'
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32
  },
  emptyText: {
    fontSize: 14,
    marginTop: 8
  },
  spendingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  spendingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center'
  },
  categoryEmoji: {
    fontSize: 18
  },
  spendingDetails: {
    flex: 1
  },
  spendingName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2
  },
  spendingAmount: {
    fontSize: 13
  },
  spendingRight: {
    alignItems: 'flex-end'
  },
  percentage: {
    fontSize: 15,
    fontWeight: '700'
  },
  twinCards: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 24,
    gap: 12
  },
  twinCard: {
    flex: 1,
    borderRadius: 24,
    padding: 20,
    shadowColor: '#3B5998',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3
  },
  twinIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12
  },
  twinLabel: {
    fontSize: 13,
    marginBottom: 8,
    fontWeight: '600'
  },
  twinValue: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4
  },
  twinSubtitle: {
    fontSize: 12,
    fontWeight: '600'
  },
  miniChart: {
    marginTop: 8,
    height: 60,
    marginLeft: -5,
    marginRight: -5
  },
  tipCard: {
    marginHorizontal: 20,
    marginTop: 24,
    borderRadius: 24,
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16
  },
  tipIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  tipContent: {
    flex: 1
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4
  },
  tipText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    lineHeight: 18
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end'
  },
  modalContent: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700'
  },
  modalClose: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center'
  },
  inputGroup: {
    marginBottom: 16
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8
  },
  input: {
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    borderWidth: 1
  },
  cadenceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  cadenceBtn: {
    flexBasis: '48%',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center'
  },
  cadenceBtnText: {
    fontSize: 14,
    fontWeight: '600'
  },
  saveBtn: {
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginTop: 8
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700'
  }
});

export default DashboardScreen;
