import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { v4 as uuid } from 'uuid';
import Card from '@/components/layout/Card';
import ProgressBar from '@/components/charts/ProgressBar';
import SelectField from '@/components/form/SelectField';
import { useTheme } from '@/theme';
import { useSavings } from '@/hooks/useSavings';
import { useFinance } from '@/providers/FinanceProvider';

const brandBlue = '#3B5998';
const brandCoral = '#E67A7A';
const brandGold = '#E6A64D';
const brandMint = '#4ECDC4';

const emptyGoal = {
  name: '',
  targetAmount: '',
  currentAmount: '',
  dueDate: ''
};

const SavingsScreen = () => {
  const { colors, resolved } = useTheme();
  const isDark = resolved === 'dark';
  const { buckets, updateBucket } = useSavings();
  const { emergencyPlan, monthlyIncome } = useFinance();

  const [goalForm, setGoalForm] = useState(emptyGoal);
  const [windfall, setWindfall] = useState('');
  const [contribution, setContribution] = useState({ bucketId: '', amount: '' });
  const [goalModalVisible, setGoalModalVisible] = useState(false);

  const cardBg = isDark ? '#1F2937' : '#FFFFFF';
  const bgColor = isDark ? '#111827' : '#F8F9FC';
  const textPrimary = isDark ? '#F9FAFB' : '#1A1F36';
  const textSecondary = isDark ? '#9CA3AF' : '#8B93A7';
  const borderColor = isDark ? 'rgba(255,255,255,0.1)' : '#E5E7EF';

  const safeMonthlyIncome = Number.isFinite(monthlyIncome) ? (monthlyIncome as number) : undefined;
  const safeMonthsCovered = Number.isFinite(emergencyPlan.monthsCovered)
    ? emergencyPlan.monthsCovered
    : undefined;
  const safeEmergencyMin = Number.isFinite(emergencyPlan.recommendedMin)
    ? emergencyPlan.recommendedMin
    : undefined;
  const formatCurrency = (value?: number) =>
    Number.isFinite(value) ? `$${(value as number).toLocaleString()}` : '--';

  const totalSaved = useMemo(
    () => buckets.reduce((sum, bucket) => sum + bucket.currentAmount, 0),
    [buckets]
  );
  const totalTargets = useMemo(
    () => buckets.reduce((sum, bucket) => sum + bucket.targetAmount, 0),
    [buckets]
  );
  const overallProgress = totalTargets > 0 ? Math.min(1, totalSaved / totalTargets) : 0;

  const recommendedSavings = safeMonthlyIncome ? safeMonthlyIncome * 0.2 : undefined;
  const recommendedEmergency = safeMonthlyIncome
    ? safeMonthlyIncome * 3
    : safeEmergencyMin;

  const windfallAdvice = useMemo(() => {
    const amount = Number(windfall);
    if (!windfall || Number.isNaN(amount) || amount <= 0) {
      return 'Add a windfall amount to see how to allocate it calmly.';
    }
    const emergencyTarget = safeEmergencyMin ?? recommendedEmergency ?? 0;
    const emergencyGap = Math.max(0, emergencyTarget - totalSaved);
    const emergencyAllocation =
      emergencyGap > 0 ? Math.min(emergencyGap, amount * 0.5) : amount * 0.3;
    const goalsAllocation = (amount - emergencyAllocation) * 0.5;
    const lifestyle = Math.max(0, amount - emergencyAllocation - goalsAllocation);
    return `Suggested plan: $${emergencyAllocation.toFixed(0)} toward emergency reserves, $${goalsAllocation.toFixed(0)} toward goals, $${lifestyle.toFixed(0)} for flexible use.`;
  }, [windfall, safeEmergencyMin, recommendedEmergency, totalSaved]);

  const handleSaveGoal = async () => {
    const target = Number(goalForm.targetAmount);
    const current = Number(goalForm.currentAmount || '0');
    if (!goalForm.name.trim() || Number.isNaN(target) || target <= 0) {
      Alert.alert('Missing details', 'Add a name and target amount to track this goal.');
      return;
    }
    try {
      await updateBucket({
        id: uuid(),
        name: goalForm.name.trim(),
        targetAmount: target,
        currentAmount: Number.isNaN(current) ? 0 : current,
        dueDate: goalForm.dueDate || undefined,
        milestonePercents: [25, 50, 75, 100]
      });
      setGoalForm(emptyGoal);
      setGoalModalVisible(false);
    } catch {
      Alert.alert('Save failed', 'Unable to create this goal right now.');
    }
  };

  const handleContribution = async () => {
    const bucket = buckets.find(b => b.id === contribution.bucketId);
    const amount = Number(contribution.amount);
    if (!bucket) {
      Alert.alert('Choose a bucket', 'Select a goal before logging savings.');
      return;
    }
    if (Number.isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid amount', 'Enter a positive number to continue.');
      return;
    }
    if (bucket.currentAmount >= bucket.targetAmount) {
      Alert.alert('Goal reached', 'This goal is already fully funded.');
      return;
    }
    try {
      await updateBucket({
        ...bucket,
        currentAmount: Math.min(bucket.targetAmount, bucket.currentAmount + amount)
      });
      setContribution({ bucketId: '', amount: '' });
    } catch {
      Alert.alert('Update failed', 'Unable to log this contribution.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: bgColor }}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Card style={[styles.heroCard, { backgroundColor: cardBg, borderColor }]}>
          <View style={styles.heroHeader}>
            <View>
              <Text style={[styles.heroSubtitle, { color: textSecondary }]}>Total saved</Text>
              <Text style={[styles.heroTitle, { color: textPrimary }]}>
                ${totalSaved.toLocaleString()}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: brandCoral }]}
              onPress={() => setGoalModalVisible(true)}
              activeOpacity={0.85}
            >
              <MaterialIcons name="add" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={[styles.heroBadge, { backgroundColor: isDark ? 'rgba(59,89,152,0.2)' : '#EEF2FF' }]}>
              <Text style={[styles.heroBadgeLabel, { color: brandBlue }]}>Plan</Text>
              <Text style={[styles.heroBadgeValue, { color: brandBlue }]}>
                {(overallProgress * 100).toFixed(0)}%
              </Text>
            </View>
          </View>
          <ProgressBar progress={overallProgress} />
          <View style={styles.heroMetaRow}>
            <View>
              <Text style={[styles.heroMetaLabel, { color: textSecondary }]}>Monthly income</Text>
              <Text style={[styles.heroMetaValue, { color: textPrimary }]}>
                {formatCurrency(safeMonthlyIncome)}
              </Text>
            </View>
            <View>
              <Text style={[styles.heroMetaLabel, { color: textSecondary }]}>Emergency coverage</Text>
              <Text style={[styles.heroMetaValue, { color: brandMint }]}>
                {safeMonthsCovered !== undefined ? `${safeMonthsCovered.toFixed(1)} months` : '--'}
              </Text>
            </View>
            <View>
              <Text style={[styles.heroMetaLabel, { color: textSecondary }]}>Goals</Text>
              <Text style={[styles.heroMetaValue, { color: brandGold }]}>
                {buckets.length} active
              </Text>
            </View>
          </View>
        </Card>

        <View style={styles.quickActions}>
          <Card style={[styles.quickCard, { backgroundColor: cardBg, borderColor }]}>
            <View style={[styles.quickIcon, { backgroundColor: isDark ? 'rgba(78,205,196,0.15)' : '#ECFDF5' }]}>
              <MaterialIcons name="shield" size={22} color={brandMint} />
            </View>
            <Text style={[styles.quickLabel, { color: textSecondary }]}>Emergency target</Text>
            <Text style={[styles.quickValue, { color: textPrimary }]}>
              {formatCurrency(recommendedEmergency)}
            </Text>
            <Text style={[styles.quickHint, { color: textSecondary }]}>
              Covers 3 months of needs
            </Text>
          </Card>

          <Card style={[styles.quickCard, { backgroundColor: cardBg, borderColor }]}>
            <View style={[styles.quickIcon, { backgroundColor: isDark ? 'rgba(59,89,152,0.15)' : '#EFF6FF' }]}>
              <MaterialIcons name="savings" size={22} color={brandBlue} />
            </View>
            <Text style={[styles.quickLabel, { color: textSecondary }]}>Monthly savings</Text>
            <Text style={[styles.quickValue, { color: textPrimary }]}>
              {formatCurrency(recommendedSavings)}
            </Text>
            <Text style={[styles.quickHint, { color: textSecondary }]}>
              20% guardrail (50/30/20)
            </Text>
          </Card>
        </View>

        <Card style={[styles.windfallCard, { backgroundColor: cardBg, borderColor }]}>
          <Text style={[styles.sectionTitle, { color: textPrimary }]}>Windfall advisor</Text>
          <Text style={{ color: textSecondary, marginBottom: 12 }}>
            Enter bonuses or side income to see a calm allocation.
          </Text>
          <View style={[styles.amountField, { borderColor, backgroundColor: isDark ? colors.surface : '#FFFFFF' }]}>
            <Text style={[styles.amountPrefix, { color: textSecondary }]}>$</Text>
            <TextInput
              style={[styles.amountInput, { color: textPrimary }]}
              placeholder="Enter amount"
              placeholderTextColor={textSecondary}
              keyboardType="numeric"
              value={windfall}
              onChangeText={setWindfall}
            />
          </View>
          <Text style={[styles.windfallAdvice, { color: textSecondary }]}>{windfallAdvice}</Text>
        </Card>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: textPrimary }]}>Savings buckets</Text>
          <Text style={[styles.sectionSubtitle, { color: textSecondary }]}>
            {buckets.length === 0 ? 'No goals yet' : `${buckets.length} active`}
          </Text>
        </View>

        {buckets.length === 0 ? (
          <Card style={[styles.emptyCard, { backgroundColor: cardBg, borderColor }]}>
            <MaterialIcons name="flag" size={32} color={textSecondary} />
            <Text style={[styles.emptyTitle, { color: textPrimary }]}>Add your first goal</Text>
            <Text style={[styles.emptySubtitle, { color: textSecondary }]}>
              Start with an emergency cushion or a short-term purchase.
            </Text>
          </Card>
        ) : (
          buckets.map(bucket => {
            const percent = bucket.targetAmount > 0 ? Math.min(100, (bucket.currentAmount / bucket.targetAmount) * 100) : 0;
            const suggestion =
              percent >= 75
                ? 'Steady progress—consider locking in a date.'
                : bucket.dueDate
                  ? 'Break contributions into weekly amounts.'
                  : 'Automate a monthly transfer to stay consistent.';
            return (
              <Card key={bucket.id} style={[styles.bucketCard, { backgroundColor: cardBg, borderColor }]}>
                <View style={styles.bucketHeader}>
                  <View>
                    <Text style={[styles.bucketName, { color: textPrimary }]}>{bucket.name}</Text>
                    {bucket.dueDate ? (
                      <Text style={[styles.bucketDue, { color: textSecondary }]}>
                        Due {bucket.dueDate}
                      </Text>
                    ) : null}
                  </View>
                  <View style={[styles.percentBadge, { backgroundColor: `${brandBlue}15` }]}>
                    <Text style={[styles.percentText, { color: brandBlue }]}>
                      {percent.toFixed(0)}%
                    </Text>
                  </View>
                </View>
                <ProgressBar progress={percent / 100} />
                <Text style={[styles.bucketAmounts, { color: textSecondary }]}>
                  ${bucket.currentAmount.toLocaleString()} / ${bucket.targetAmount.toLocaleString()}
                </Text>
                <Text style={[styles.bucketHint, { color: textSecondary }]}>{suggestion}</Text>
              </Card>
            );
          })
        )}

        {buckets.length > 0 && (
          <Card style={[styles.contributionCard, { backgroundColor: cardBg, borderColor }]}>
            <Text style={[styles.sectionTitle, { color: textPrimary }]}>Log a contribution</Text>
            <SelectField
              value={contribution.bucketId}
              label="Choose bucket"
              options={buckets.map(bucket => ({ label: bucket.name, value: bucket.id }))}
              onChange={value => setContribution(prev => ({ ...prev, bucketId: value }))}
            />
            <View style={[styles.amountField, { borderColor, backgroundColor: isDark ? colors.surface : '#FFFFFF' }]}>
              <Text style={[styles.amountPrefix, { color: textSecondary }]}>$</Text>
              <TextInput
                style={[styles.amountInput, { color: textPrimary }]}
                placeholder="Contribution amount"
                placeholderTextColor={textSecondary}
                keyboardType="numeric"
                value={contribution.amount}
                onChangeText={text => setContribution(prev => ({ ...prev, amount: text }))}
              />
            </View>
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: brandBlue }]}
              onPress={handleContribution}
              activeOpacity={0.85}
            >
              <MaterialIcons name="check" size={18} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Log contribution</Text>
            </TouchableOpacity>
          </Card>
        )}

      </ScrollView>

      <Modal
        transparent
        animationType="slide"
        visible={goalModalVisible}
        onRequestClose={() => setGoalModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: cardBg }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: textPrimary }]}>New savings goal</Text>
              <TouchableOpacity
                style={[styles.closeBtn, { backgroundColor: bgColor }]}
                onPress={() => {
                  setGoalModalVisible(false);
                  setGoalForm(emptyGoal);
                }}
              >
                <MaterialIcons name="close" size={20} color={textSecondary} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={[
                styles.input,
                {
                  borderColor,
                  backgroundColor: isDark ? colors.surface : '#FFFFFF',
                  color: textPrimary
                }
              ]}
              placeholder="Goal name"
              placeholderTextColor={textSecondary}
              value={goalForm.name}
              onChangeText={text => setGoalForm(prev => ({ ...prev, name: text }))}
            />
            <View style={styles.row}>
              <View style={styles.flex}>
                <TextInput
                  style={[
                    styles.input,
                    {
                      borderColor,
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                      color: textPrimary
                    }
                  ]}
                  placeholder="Target amount"
                  placeholderTextColor={textSecondary}
                  keyboardType="numeric"
                  value={goalForm.targetAmount}
                  onChangeText={text => setGoalForm(prev => ({ ...prev, targetAmount: text }))}
                />
              </View>
              <View style={[styles.flex, styles.rowSpacing]}>
                <TextInput
                  style={[
                    styles.input,
                    {
                      borderColor,
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                      color: textPrimary
                    }
                  ]}
                  placeholder="Current amount"
                  placeholderTextColor={textSecondary}
                  keyboardType="numeric"
                  value={goalForm.currentAmount}
                  onChangeText={text => setGoalForm(prev => ({ ...prev, currentAmount: text }))}
                />
              </View>
            </View>
            <TextInput
              style={[
                styles.input,
                {
                  borderColor,
                  backgroundColor: isDark ? colors.surface : '#FFFFFF',
                  color: textPrimary
                }
              ]}
              placeholder="Due date (optional)"
              placeholderTextColor={textSecondary}
              value={goalForm.dueDate}
              onChangeText={text => setGoalForm(prev => ({ ...prev, dueDate: text }))}
            />
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: brandCoral }]}
              onPress={handleSaveGoal}
              activeOpacity={0.85}
            >
              <MaterialIcons name="check" size={18} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Save goal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 140,
    gap: 16
  },
  heroCard: {
    borderWidth: 1,
    borderRadius: 28,
    padding: 20,
    gap: 16
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  heroSubtitle: {
    fontSize: 14,
    fontWeight: '600'
  },
  heroTitle: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center'
  },
  heroBadge: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    minWidth: 80
  },
  heroBadgeLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase'
  },
  heroBadgeValue: {
    fontSize: 20,
    fontWeight: '800'
  },
  heroMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  heroMetaLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    fontWeight: '600'
  },
  heroMetaValue: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4
  },
  quickActions: {
    flexDirection: 'row',
    gap: 12
  },
  quickCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    alignItems: 'flex-start',
    gap: 6
  },
  quickIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4
  },
  quickLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: '600'
  },
  quickValue: {
    fontSize: 18,
    fontWeight: '700'
  },
  quickHint: {
    fontSize: 12
  },
  windfallCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 18,
    gap: 10
  },
  windfallAdvice: {
    fontSize: 13,
    lineHeight: 20
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700'
  },
  sectionSubtitle: {
    fontSize: 13
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 8
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700'
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center'
  },
  bucketCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    gap: 8
  },
  bucketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  bucketName: {
    fontSize: 16,
    fontWeight: '700'
  },
  bucketDue: {
    fontSize: 12
  },
  percentBadge: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  percentText: {
    fontSize: 13,
    fontWeight: '700'
  },
  bucketAmounts: {
    fontSize: 13
  },
  bucketHint: {
    fontSize: 12
  },
  contributionCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 18,
    gap: 12
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    marginBottom: 8
  },
  row: {
    flexDirection: 'row',
    gap: 12
  },
  rowSpacing: {
    marginLeft: 0
  },
  flex: {
    flex: 1
  },
  amountField: {
    borderWidth: 1,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 8
  },
  amountPrefix: {
    fontSize: 16,
    fontWeight: '700',
    marginRight: 6
  },
  amountInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 10
  },
  primaryButton: {
    borderRadius: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 8
  },
  emptyButtonText: {
    fontWeight: '700'
  },
  bucketHintText: {
    fontSize: 12
  },
  amountStack: {
    alignItems: 'flex-end'
  },
  incomeSubAmount: {
    fontSize: 12
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10
  },
  actionButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6
  },
  actionText: {
    fontSize: 13,
    fontWeight: '700'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end'
  },
  modalContent: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    gap: 12
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700'
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center'
  }
});

export default SavingsScreen;
