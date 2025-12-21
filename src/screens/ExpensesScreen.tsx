import { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput, Switch } from 'react-native';
import TransactionList from '@/components/lists/TransactionList';
import { useExpenses } from '@/hooks/useExpenses';
import { exportExpensesToCsv, exportExpensesToPdf } from '@/services/exportService';
import { useTheme } from '@/theme';
import { v4 as uuid } from 'uuid';
import { CORE_CATEGORIES } from '@/data/categories';
import SelectField from '@/components/form/SelectField';
import Card from '@/components/layout/Card';
import ProgressBar from '@/components/charts/ProgressBar';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

// Brand colors
const brandBlue = '#3B5998';
const brandCoral = '#E67A7A';
const brandGold = '#E6A64D';
const brandMint = '#4ECDC4';

const ExpensesScreen = () => {
  const { colors, resolved } = useTheme();
  const isDark = resolved === 'dark';
  const { expenses, addExpense, isLoading } = useExpenses();
  const [expenseModalVisible, setExpenseModalVisible] = useState(false);
  const [range, setRange] = useState<'Monthly' | 'Weekly' | 'Yearly'>('Monthly');
  const [viewMode, setViewMode] = useState<'list' | 'category' | 'timeline'>('list');

  const initialExpenseState = {
    categoryId: CORE_CATEGORIES[0].id,
    merchant: '',
    amount: '',
    notes: '',
    attachReceipt: false,
    isRecurring: false
  };
  const [expenseDraft, setExpenseDraft] = useState(initialExpenseState);

  const cardBg = isDark ? '#1F2937' : '#FFFFFF';
  const bgColor = isDark ? '#111827' : '#F8F9FC';
  const textPrimary = isDark ? '#F9FAFB' : '#1A1F36';
  const textSecondary = isDark ? '#9CA3AF' : '#8B93A7';
  const borderColor = isDark ? 'rgba(255,255,255,0.1)' : '#E8EBF2';
  const coralBg = isDark ? 'rgba(230, 122, 122, 0.15)' : '#FFF0F5';

  const total = useMemo(() => expenses.reduce((sum, exp) => sum + exp.amount, 0), [expenses]);

  const categorySummary = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach(exp => {
      map[exp.categoryId] = (map[exp.categoryId] ?? 0) + exp.amount;
    });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([categoryId, amount]) => ({
        categoryId,
        amount,
        name: CORE_CATEGORIES.find(cat => cat.id === categoryId)?.name ?? categoryId,
        color: CORE_CATEGORIES.find(cat => cat.id === categoryId)?.color ?? brandBlue
      }));
  }, [expenses]);

  const timelineEntries = useMemo(() => {
    const grouped: Record<string, number> = {};
    expenses.forEach(exp => {
      const date = new Date(exp.occurredAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
      grouped[date] = (grouped[date] ?? 0) + exp.amount;
    });
    return Object.entries(grouped)
      .sort((a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime())
      .map(([date, amount]) => ({ date, amount }));
  }, [expenses]);

  const handleSaveExpense = () => {
    const amount = Number(expenseDraft.amount);
    if (!expenseDraft.merchant || Number.isNaN(amount)) return;
    addExpense({
      id: uuid(),
      categoryId: expenseDraft.categoryId,
      amount,
      merchant: expenseDraft.merchant,
      notes: expenseDraft.notes,
      occurredAt: new Date().toISOString(),
      isRecurring: expenseDraft.isRecurring,
      attachReceipt: expenseDraft.attachReceipt,
      captureLocation: true
    }).then(() => {
      setExpenseModalVisible(false);
      setExpenseDraft(initialExpenseState);
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: bgColor }}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={[styles.header, { backgroundColor: cardBg, borderColor }]}>
          <View style={styles.headerContent}>
            <View style={styles.headerTop}>
              <View>
                <Text style={[styles.headerSubtitle, { color: textSecondary }]}>
                  Total {range} Spending
                </Text>
                <Text style={[styles.headerTitle, { color: textPrimary }]}>
                  ${total.toLocaleString()}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: brandCoral }]}
                onPress={() => setExpenseModalVisible(true)}
                activeOpacity={0.8}
              >
                <MaterialIcons name="add" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Range Selector */}
            <View style={styles.rangeSelector}>
              {['Monthly', 'Weekly', 'Yearly'].map(option => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.rangeChip,
                    {
                      backgroundColor: range === option ? brandCoral : bgColor,
                      borderColor: range === option ? brandCoral : borderColor
                    }
                  ]}
                  onPress={() => setRange(option as any)}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.rangeChipText,
                    { color: range === option ? '#FFFFFF' : textPrimary }
                  ]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: cardBg, borderColor }]}
            onPress={() => exportExpensesToCsv(expenses)}
            activeOpacity={0.7}
          >
            <View style={[styles.actionIcon, { backgroundColor: isDark ? 'rgba(78, 205, 196, 0.15)' : '#F0FFF9' }]}>
              <MaterialIcons name="file-download" size={24} color={brandMint} />
            </View>
            <Text style={[styles.actionLabel, { color: textPrimary }]}>
              Export CSV
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: cardBg, borderColor }]}
            onPress={() => exportExpensesToPdf(expenses)}
            activeOpacity={0.7}
          >
            <View style={[styles.actionIcon, { backgroundColor: isDark ? 'rgba(230, 166, 77, 0.15)' : '#FFF9F0' }]}>
              <MaterialIcons name="picture-as-pdf" size={24} color={brandGold} />
            </View>
            <Text style={[styles.actionLabel, { color: textPrimary }]}>
              Export PDF
            </Text>
          </TouchableOpacity>
        </View>

        {/* View Mode Switcher */}
        <View style={styles.modeSwitcher}>
          {[
            { mode: 'list', icon: 'format-list-bulleted', label: 'List' },
            { mode: 'category', icon: 'pie-chart', label: 'Category' },
            { mode: 'timeline', icon: 'timeline', label: 'Timeline' }
          ].map(({ mode, icon, label }) => (
            <TouchableOpacity
              key={mode}
              style={[
                styles.modeBtn,
                {
                  backgroundColor: viewMode === mode ? brandBlue : bgColor,
                  borderColor: viewMode === mode ? brandBlue : borderColor
                }
              ]}
              onPress={() => setViewMode(mode as any)}
              activeOpacity={0.7}
            >
              <MaterialIcons
                name={icon}
                size={20}
                color={viewMode === mode ? '#FFFFFF' : textSecondary}
              />
              <Text style={[
                styles.modeBtnText,
                { color: viewMode === mode ? '#FFFFFF' : textPrimary }
              ]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* List View */}
        {viewMode === 'list' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                Recent Transactions
              </Text>
              <View style={[styles.countBadge, { backgroundColor: coralBg }]}>
                <Text style={[styles.countText, { color: brandCoral }]}>
                  {expenses.length}
                </Text>
              </View>
            </View>
            {expenses.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: cardBg }]}>
                <View style={[styles.emptyIcon, { backgroundColor: coralBg }]}>
                  <Text style={styles.emptyEmoji}>🧾</Text>
                </View>
                <Text style={[styles.emptyTitle, { color: textPrimary }]}>
                  No expenses yet
                </Text>
                <Text style={[styles.emptyText, { color: textSecondary }]}>
                  Start tracking your spending by adding your first expense
                </Text>
              </View>
            ) : (
              <View style={styles.listContainer}>
                <TransactionList data={expenses} />
              </View>
            )}
          </View>
        )}

        {/* Category View */}
        {viewMode === 'category' && (
          <View style={[styles.categoryCard, { backgroundColor: cardBg }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                By Category
              </Text>
            </View>
            {categorySummary.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={[styles.emptyText, { color: textSecondary }]}>
                  No category data available
                </Text>
              </View>
            ) : (
              categorySummary.map(category => (
                <View key={category.categoryId} style={styles.categoryItem}>
                  <View style={styles.categoryHeader}>
                    <View style={styles.categoryLeft}>
                      <View style={[styles.categoryDot, { backgroundColor: category.color }]} />
                      <Text style={[styles.categoryName, { color: textPrimary }]}>
                        {category.name}
                      </Text>
                    </View>
                    <View style={styles.categoryRight}>
                      <Text style={[styles.categoryAmount, { color: textPrimary }]}>
                        ${category.amount.toFixed(0)}
                      </Text>
                      <Text style={[styles.categoryPercent, { color: textSecondary }]}>
                        {total > 0 ? Math.round((category.amount / total) * 100) : 0}%
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.progressBar, { backgroundColor: bgColor }]}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${total > 0 ? (category.amount / total) * 100 : 0}%`,
                          backgroundColor: category.color
                        }
                      ]}
                    />
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* Timeline View */}
        {viewMode === 'timeline' && (
          <View style={[styles.timelineCard, { backgroundColor: cardBg }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                Timeline
              </Text>
            </View>
            {timelineEntries.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={[styles.emptyText, { color: textSecondary }]}>
                  No timeline data available
                </Text>
              </View>
            ) : (
              timelineEntries.map((entry, idx) => (
                <View key={idx} style={[styles.timelineItem, { borderColor }]}>
                  <View style={styles.timelineLeft}>
                    <View style={[styles.timelineDot, { backgroundColor: brandCoral }]} />
                    <Text style={[styles.timelineDate, { color: textSecondary }]}>
                      {entry.date}
                    </Text>
                  </View>
                  <Text style={[styles.timelineAmount, { color: textPrimary }]}>
                    ${entry.amount.toFixed(0)}
                  </Text>
                </View>
              ))
            )}
          </View>
        )}

        {isLoading && (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: textSecondary }]}>
              Syncing expenses...
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Add Expense Modal */}
      <Modal
        visible={expenseModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setExpenseModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: cardBg }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: textPrimary }]}>
                ➕ Add Expense
              </Text>
              <TouchableOpacity
                onPress={() => setExpenseModalVisible(false)}
                style={[styles.closeBtn, { backgroundColor: bgColor }]}
              >
                <MaterialIcons name="close" size={24} color={textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: textPrimary }]}>Category</Text>
              <SelectField
                value={expenseDraft.categoryId}
                options={CORE_CATEGORIES.map(category => ({
                  label: category.name,
                  value: category.id
                }))}
                onChange={value => setExpenseDraft(prev => ({ ...prev, categoryId: value }))}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: textPrimary }]}>Merchant</Text>
              <TextInput
                style={[styles.input, {
                  backgroundColor: bgColor,
                  borderColor,
                  color: textPrimary
                }]}
                placeholder="e.g., Starbucks, Amazon"
                placeholderTextColor={textSecondary}
                value={expenseDraft.merchant}
                onChangeText={text => setExpenseDraft(prev => ({ ...prev, merchant: text }))}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: textPrimary }]}>Amount</Text>
              <View style={[styles.amountInput, { backgroundColor: bgColor, borderColor }]}>
                <Text style={[styles.dollarSign, { color: textSecondary }]}>$</Text>
                <TextInput
                  style={[styles.amountField, { color: textPrimary }]}
                  placeholder="0.00"
                  placeholderTextColor={textSecondary}
                  keyboardType="numeric"
                  value={expenseDraft.amount}
                  onChangeText={text => setExpenseDraft(prev => ({ ...prev, amount: text }))}
                />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: textPrimary }]}>Notes (Optional)</Text>
              <TextInput
                style={[styles.textArea, {
                  backgroundColor: bgColor,
                  borderColor,
                  color: textPrimary
                }]}
                placeholder="Add any notes..."
                placeholderTextColor={textSecondary}
                multiline
                numberOfLines={3}
                value={expenseDraft.notes}
                onChangeText={text => setExpenseDraft(prev => ({ ...prev, notes: text }))}
              />
            </View>

            <View style={[styles.switchRow, { backgroundColor: bgColor }]}>
              <View style={styles.switchLeft}>
                <MaterialIcons name="camera-alt" size={20} color={textSecondary} />
                <Text style={[styles.switchLabel, { color: textPrimary }]}>
                  Attach Receipt
                </Text>
              </View>
              <Switch
                value={expenseDraft.attachReceipt}
                onValueChange={value => setExpenseDraft(prev => ({ ...prev, attachReceipt: value }))}
                trackColor={{ false: borderColor, true: brandMint }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={[styles.switchRow, { backgroundColor: bgColor }]}>
              <View style={styles.switchLeft}>
                <MaterialIcons name="repeat" size={20} color={textSecondary} />
                <Text style={[styles.switchLabel, { color: textPrimary }]}>
                  Recurring Expense
                </Text>
              </View>
              <Switch
                value={expenseDraft.isRecurring}
                onValueChange={value => setExpenseDraft(prev => ({ ...prev, isRecurring: value }))}
                trackColor={{ false: borderColor, true: brandMint }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.cancelBtn, { backgroundColor: bgColor }]}
                onPress={() => setExpenseModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={[styles.cancelBtnText, { color: textPrimary }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: brandCoral }]}
                onPress={handleSaveExpense}
                activeOpacity={0.8}
              >
                <MaterialIcons name="check" size={20} color="#FFFFFF" />
                <Text style={styles.saveBtnText}>
                  Save Expense
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingBottom: 24
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    borderBottomWidth: 1,
    shadowColor: brandCoral,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
    marginBottom: 20
  },
  headerContent: {
    gap: 20
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  headerSubtitle: {
    fontSize: 14,
    marginBottom: 6,
    fontWeight: '500'
  },
  headerTitle: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1
  },
  addButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: brandCoral,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6
  },
  rangeSelector: {
    flexDirection: 'row',
    gap: 10
  },
  rangeChip: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1
  },
  rangeChipText: {
    fontSize: 14,
    fontWeight: '700'
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20
  },
  actionCard: {
    flex: 1,
    borderRadius: 20,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2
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
    fontSize: 13,
    fontWeight: '700'
  },
  modeSwitcher: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 20
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    paddingVertical: 12,
    borderWidth: 1
  },
  modeBtnText: {
    fontSize: 13,
    fontWeight: '700'
  },
  section: {
    paddingHorizontal: 20
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5
  },
  countBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center'
  },
  countText: {
    fontSize: 14,
    fontWeight: '800'
  },
  emptyCard: {
    borderRadius: 24,
    padding: 40,
    alignItems: 'center'
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20
  },
  emptyEmoji: {
    fontSize: 40
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center'
  },
  listContainer: {
    borderRadius: 20
  },
  categoryCard: {
    marginHorizontal: 20,
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3
  },
  categoryItem: {
    marginBottom: 20
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1
  },
  categoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6
  },
  categoryName: {
    fontSize: 15,
    fontWeight: '700'
  },
  categoryRight: {
    alignItems: 'flex-end'
  },
  categoryAmount: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 2
  },
  categoryPercent: {
    fontSize: 12,
    fontWeight: '600'
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    borderRadius: 4
  },
  timelineCard: {
    marginHorizontal: 20,
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3
  },
  timelineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1
  },
  timelineLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5
  },
  timelineDate: {
    fontSize: 14,
    fontWeight: '600'
  },
  timelineAmount: {
    fontSize: 17,
    fontWeight: '800'
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center'
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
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
    fontWeight: '800',
    letterSpacing: -0.5
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center'
  },
  formGroup: {
    marginBottom: 20
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10
  },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    fontSize: 16
  },
  amountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16
  },
  dollarSign: {
    fontSize: 20,
    fontWeight: '700',
    marginRight: 8
  },
  amountField: {
    flex: 1,
    padding: 16,
    fontSize: 16,
    paddingLeft: 0
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    fontSize: 15,
    minHeight: 90,
    textAlignVertical: 'top'
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12
  },
  switchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '600'
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12
  },
  cancelBtn: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center'
  },
  cancelBtnText: {
    fontSize: 16,
    fontWeight: '700'
  },
  saveBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
    paddingVertical: 16
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700'
  }
});

export default ExpensesScreen;