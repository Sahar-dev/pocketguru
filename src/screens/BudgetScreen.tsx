import { ScrollView, View, Text, StyleSheet, Switch } from 'react-native';
import ProgressDonut from '@/components/charts/ProgressDonut';
import { useBudgets } from '@/hooks/useBudgets';
import { FINANCIAL_RULES } from '@/models/finance';
import { useTheme } from '@/theme';

const BudgetScreen = () => {
  const { colors } = useTheme();
  const { budgets, saveBudget } = useBudgets();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.heading, { color: colors.textPrimary }]}>Budgets</Text>
      <Text style={{ color: colors.textSecondary, marginBottom: 12 }}>
        50/30/20 rule - needs {FINANCIAL_RULES.fiftyThirtyTwenty.needs * 100}% | wants {FINANCIAL_RULES.fiftyThirtyTwenty.wants * 100}% | savings {FINANCIAL_RULES.fiftyThirtyTwenty.savings * 100}%.
      </Text>
      {budgets.map(budget => {
        const percent = (budget.spent / budget.limit) * 100;
        return (
          <View key={budget.id} style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.row}>
              <ProgressDonut percent={percent} size={80} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>{budget.categoryId}</Text>
                <Text style={[styles.value, { color: colors.textSecondary }]}>${budget.spent.toFixed(0)} / ${budget.limit.toFixed(0)}</Text>
                <Text style={{ color: colors.textSecondary }}>
                  {budget.cadence.toUpperCase()} | rollover {budget.rolloverEnabled ? 'on' : 'off'}
                </Text>
              </View>
              <Switch value={budget.rolloverEnabled} onValueChange={value => saveBudget({ ...budget, rolloverEnabled: value })} />
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 120 },
  heading: { fontSize: 26, fontWeight: '700', marginBottom: 12 },
  card: { borderRadius: 16, padding: 12, marginTop: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
  label: { fontSize: 16, fontWeight: '600' },
  value: { marginTop: 4 }
});

export default BudgetScreen;
