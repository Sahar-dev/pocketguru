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
import Card from '@/components/layout/Card';
import { useTheme } from '@/theme';
import { useIncomeSources } from '@/hooks/useIncomeSources';
import { IncomeCadence, IncomeType, type IncomeSource } from '@/models/finance';

const cadenceOptions: Array<{ key: IncomeCadence; label: string; detail: string }> = [
  { key: 'monthly', label: 'Monthly', detail: '12x per year' },
  { key: 'biweekly', label: 'Bi-weekly', detail: '26x per year' },
  { key: 'weekly', label: 'Weekly', detail: '52x per year' },
  { key: 'irregular', label: 'Irregular', detail: 'Variable' }
];

const typeOptions: Array<{ key: IncomeType; label: string; icon: string; color: string }> = [
  { key: 'primary', label: 'Primary job', icon: 'business-center', color: '#3B5998' },
  { key: 'freelance', label: 'Freelance', icon: 'laptop-mac', color: '#8B5CF6' },
  { key: 'bonus', label: 'Bonus', icon: 'card-giftcard', color: '#E6A64D' },
  { key: 'other', label: 'Other', icon: 'more-horiz', color: '#64748B' }
];

const emptyForm = {
  name: '',
  amount: '',
  cadence: 'monthly' as IncomeCadence,
  type: 'primary' as IncomeType,
  notes: ''
};

const cadenceToAnnual = (amount: number, cadence: IncomeCadence) => {
  switch (cadence) {
    case 'monthly':
      return amount * 12;
    case 'biweekly':
      return amount * 26;
    case 'weekly':
      return amount * 52;
    default:
      return amount;
  }
};

const IncomeScreen = () => {
  const { colors, resolved } = useTheme();
  const isDark = resolved === 'dark';
  const { incomes, monthlyIncome, mainIncomeShare, upsertIncome, removeIncome } = useIncomeSources();

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [incomeToDelete, setIncomeToDelete] = useState<IncomeSource | null>(null);

  const annualIncome = useMemo(
    () => incomes.reduce((sum, income) => sum + cadenceToAnnual(income.amount, income.cadence), 0),
    [incomes]
  );

  const orderedIncomes = useMemo(() => {
    const priority: Record<IncomeType, number> = { primary: 0, freelance: 1, bonus: 2, other: 3 };
    return [...incomes].sort((a, b) => priority[a.type] - priority[b.type]);
  }, [incomes]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async () => {
    const numericAmount = Number(form.amount.replace(/,/g, ''));
    if (!form.name.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      Alert.alert('Invalid input', 'Please enter a valid name and amount.');
      return;
    }

    try {
      await upsertIncome({
        id: editingId ?? undefined,
        name: form.name.trim(),
        amount: numericAmount,
        cadence: form.cadence,
        type: form.type,
        notes: form.notes.trim() || undefined
      });
      resetForm();
    } catch {
      Alert.alert('Save failed', 'Unable to save this income source right now.');
    }
  };

  const handleEdit = (income: IncomeSource) => {
    setForm({
      name: income.name,
      amount: income.amount.toString(),
      cadence: income.cadence,
      type: income.type,
      notes: income.notes ?? ''
    });
    setEditingId(income.id);
    setShowForm(true);
  };

  const confirmDelete = (income: IncomeSource) => {
    setIncomeToDelete(income);
    setDeleteModalVisible(true);
  };

  const handleDelete = async () => {
    if (!incomeToDelete) return;
    try {
      await removeIncome(incomeToDelete.id);
    } finally {
      setDeleteModalVisible(false);
      setIncomeToDelete(null);
    }
  };

  const background = colors.background;
  const cardColor = colors.card;
  const borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)';

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: background }}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Card style={[styles.summaryCard, { backgroundColor: cardColor }]}>
          <View style={styles.summaryRow}>
            <View>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Monthly total</Text>
              <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
                ${monthlyIncome.toLocaleString()}
              </Text>
            </View>
            <View style={styles.summaryDivider} />
            <View>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Annual run-rate</Text>
              <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>
                ${annualIncome.toLocaleString()}
              </Text>
            </View>
          </View>
          <View style={styles.summaryStats}>
            <View style={[styles.statChip, { borderColor }]}>
              <MaterialIcons name="pie-chart" size={18} color={colors.accent} />
              <Text style={[styles.statText, { color: colors.textPrimary }]}>
                Primary share {mainIncomeShare.toFixed(0)}%
              </Text>
            </View>
            <View style={[styles.statChip, { borderColor }]}>
              <MaterialIcons name="layers" size={18} color={colors.warning} />
              <Text style={[styles.statText, { color: colors.textPrimary }]}>
                {incomes.length} {incomes.length === 1 ? 'stream' : 'streams'}
              </Text>
            </View>
          </View>
        </Card>

        <TouchableOpacity
          style={[styles.toggleButton, { backgroundColor: colors.accent }]}
          activeOpacity={0.85}
          onPress={() => setShowForm(true)}
        >
          <MaterialIcons name="add-circle" size={20} color="#FFFFFF" />
          <Text style={styles.toggleButtonText}>{editingId ? 'Edit income' : 'Add income source'}</Text>
        </TouchableOpacity>

        {showForm && (
          <Card style={[styles.formCard, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.formHeader}>
              <Text style={[styles.formTitle, { color: colors.textPrimary }]}>
                {editingId ? 'Edit income source' : 'New income source'}
              </Text>
              <TouchableOpacity onPress={resetForm} style={styles.closeButton}>
                <MaterialIcons name="close" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Type</Text>
            <View style={styles.typeGrid}>
              {typeOptions.map(option => {
                const isSelected = form.type === option.key;
                return (
                  <TouchableOpacity
                    key={option.key}
                    style={[
                      styles.typeCard,
                      {
                        borderColor: isSelected ? option.color : borderColor,
                        backgroundColor: isSelected ? `${option.color}20` : 'transparent'
                      }
                    ]}
                    onPress={() => setForm(prev => ({ ...prev, type: option.key }))}
                    activeOpacity={0.8}
                  >
                    <MaterialIcons
                      name={option.icon}
                      size={20}
                      color={isSelected ? option.color : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.typeLabel,
                        { color: isSelected ? option.color : colors.textPrimary }
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Source name</Text>
            <TextInput
              style={[
                styles.input,
                {
                  borderColor,
                  backgroundColor: isDark ? colors.surface : '#FFFFFF',
                  color: colors.textPrimary
                }
              ]}
              placeholder="Tech Corp salary"
              placeholderTextColor={colors.textSecondary}
              value={form.name}
              onChangeText={text => setForm(prev => ({ ...prev, name: text }))}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Amount</Text>
            <View
              style={[
                styles.amountField,
                {
                  borderColor,
                  backgroundColor: isDark ? colors.surface : '#FFFFFF'
                }
              ]}
            >
              <Text style={[styles.amountPrefix, { color: colors.textSecondary }]}>$</Text>
              <TextInput
                style={[styles.amountInput, { color: colors.textPrimary }]}
                placeholder="0.00"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                value={form.amount}
                onChangeText={text => setForm(prev => ({ ...prev, amount: text }))}
              />
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Cadence</Text>
            <View style={styles.cadenceGrid}>
              {cadenceOptions.map(option => {
                const isSelected = form.cadence === option.key;
                return (
                  <TouchableOpacity
                    key={option.key}
                    style={[
                      styles.cadenceCard,
                      {
                        borderColor: isSelected ? colors.accent : borderColor,
                        backgroundColor: isSelected ? `${colors.accent}20` : 'transparent'
                      }
                    ]}
                    onPress={() => setForm(prev => ({ ...prev, cadence: option.key }))}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.cadenceLabel,
                        { color: isSelected ? colors.accent : colors.textPrimary }
                      ]}
                    >
                      {option.label}
                    </Text>
                    <Text
                      style={[
                        styles.cadenceDetail,
                        { color: isSelected ? colors.accent : colors.textSecondary }
                      ]}
                    >
                      {option.detail}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>Notes (optional)</Text>
            <TextInput
              style={[
                styles.textArea,
                {
                  borderColor,
                  backgroundColor: isDark ? colors.surface : '#FFFFFF',
                  color: colors.textPrimary
                }
              ]}
              placeholder="Add reminders about pay dates or adjustments"
              placeholderTextColor={colors.textSecondary}
              multiline
              value={form.notes}
              onChangeText={text => setForm(prev => ({ ...prev, notes: text }))}
            />

            <TouchableOpacity
              style={[styles.submitButton, { backgroundColor: colors.accent }]}
              onPress={handleSubmit}
              activeOpacity={0.85}
            >
              <MaterialIcons name={editingId ? 'check' : 'add'} size={18} color="#FFFFFF" />
              <Text style={styles.submitButtonText}>
                {editingId ? 'Update income' : 'Add income source'}
              </Text>
            </TouchableOpacity>
          </Card>
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Income streams</Text>
          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
            {incomes.length === 0 ? 'None yet' : `${incomes.length} active`}
          </Text>
        </View>

        {orderedIncomes.length === 0 ? (
          <Card style={[styles.emptyCard, { backgroundColor: cardColor, borderColor }]}>
            <MaterialIcons name="attach-money" size={40} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No income yet</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Add your first income source to start tracking.
            </Text>
            <TouchableOpacity
              style={[styles.emptyButton, { borderColor: colors.accent }]}
              onPress={() => setShowForm(true)}
            >
              <MaterialIcons name="add" size={18} color={colors.accent} />
              <Text style={[styles.emptyButtonText, { color: colors.accent }]}>Add income</Text>
            </TouchableOpacity>
          </Card>
        ) : (
          orderedIncomes.map(income => {
            const typeMeta = typeOptions.find(option => option.key === income.type)!;
            const cadenceLabel = cadenceOptions.find(option => option.key === income.cadence)?.label ?? 'Custom';
            return (
              <Card key={income.id} style={[styles.incomeCard, { backgroundColor: cardColor, borderColor }]}>
                <View style={styles.incomeHeader}>
                  <View style={[styles.iconPill, { backgroundColor: `${typeMeta.color}15` }]}>
                    <MaterialIcons name={typeMeta.icon} size={20} color={typeMeta.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.incomeName, { color: colors.textPrimary }]}>{income.name}</Text>
                    <Text style={[styles.incomeMeta, { color: colors.textSecondary }]}>
                      {typeMeta.label} • {cadenceLabel}
                    </Text>
                  </View>
                  <View style={styles.amountStack}>
                    <Text style={[styles.incomeAmount, { color: colors.textPrimary }]}>
                      ${income.amount.toLocaleString()}
                    </Text>
                    <Text style={[styles.incomeSubAmount, { color: colors.textSecondary }]}>
                      ${cadenceToAnnual(income.amount, income.cadence).toLocaleString()} / yr
                    </Text>
                  </View>
                </View>

                {income.notes ? (
                  <View style={[styles.notesRow, { backgroundColor: isDark ? colors.surface : '#F4F5F7' }]}>
                    <MaterialIcons name="info-outline" size={14} color={colors.textSecondary} />
                    <Text style={[styles.notesText, { color: colors.textSecondary }]}>{income.notes}</Text>
                  </View>
                ) : null}

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[styles.actionButton, { borderColor }]}
                    onPress={() => handleEdit(income)}
                  >
                    <MaterialIcons name="edit" size={16} color={colors.accent} />
                    <Text style={[styles.actionText, { color: colors.accent }]}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, { borderColor }]}
                    onPress={() => confirmDelete(income)}
                  >
                    <MaterialIcons name="delete-outline" size={16} color={colors.error} />
                    <Text style={[styles.actionText, { color: colors.error }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: cardColor }]}>
            <MaterialIcons name="warning" size={32} color={colors.error} />
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Delete income source?</Text>
            <Text style={[styles.modalBody, { color: colors.textSecondary }]}>
              This source will be removed from your records. You can add it back later if needed.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, { borderColor }]}
                onPress={() => setDeleteModalVisible(false)}
              >
                <Text style={[styles.modalButtonText, { color: colors.textPrimary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalDeleteButton]}
                onPress={handleDelete}
              >
                <Text style={styles.modalDeleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 140,
    gap: 16
  },
  summaryCard: {
    padding: 20,
    borderRadius: 24
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: '800',
    marginTop: 4
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(0,0,0,0.08)'
  },
  summaryStats: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16
  },
  statChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  statText: {
    fontSize: 13,
    fontWeight: '600'
  },
  toggleButton: {
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },
  toggleButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700'
  },
  formCard: {
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
    gap: 16
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '700'
  },
  closeButton: {
    padding: 6,
    borderRadius: 12
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  typeCard: {
    flexBasis: '48%',
    borderRadius: 14,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1
  },
  typeLabel: {
    fontSize: 13,
    fontWeight: '600'
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    fontSize: 16,
    marginBottom: 8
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
    marginRight: 8
  },
  amountInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 10
  },
  cadenceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  cadenceCard: {
    flexBasis: '48%',
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center'
  },
  cadenceLabel: {
    fontSize: 14,
    fontWeight: '700'
  },
  cadenceDetail: {
    fontSize: 12,
    marginTop: 2
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 80,
    padding: 14,
    textAlignVertical: 'top'
  },
  submitButton: {
    marginTop: 8,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700'
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700'
  },
  sectionSubtitle: {
    fontSize: 13
  },
  emptyCard: {
    padding: 32,
    borderRadius: 22,
    alignItems: 'center',
    borderWidth: 1,
    gap: 12
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700'
  },
  emptySubtitle: {
    textAlign: 'center',
    fontSize: 13
  },
  emptyButton: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  emptyButtonText: {
    fontSize: 14,
    fontWeight: '700'
  },
  incomeCard: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    gap: 12
  },
  incomeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  iconPill: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center'
  },
  incomeName: {
    fontSize: 16,
    fontWeight: '700'
  },
  incomeMeta: {
    fontSize: 13
  },
  amountStack: {
    alignItems: 'flex-end'
  },
  incomeAmount: {
    fontSize: 18,
    fontWeight: '700'
  },
  incomeSubAmount: {
    fontSize: 12,
    marginTop: 2
  },
  notesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12
  },
  notesText: {
    flex: 1,
    fontSize: 13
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
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    padding: 24,
    gap: 16
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700'
  },
  modalBody: {
    fontSize: 14,
    lineHeight: 20
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10
  },
  modalButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center'
  },
  modalButtonText: {
    fontSize: 14,
    fontWeight: '700'
  },
  modalDeleteButton: {
    backgroundColor: '#DD6B55',
    borderWidth: 0
  },
  modalDeleteText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700'
  }
});

export default IncomeScreen;
