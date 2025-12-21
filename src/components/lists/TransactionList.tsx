import { FlashList } from '@shopify/flash-list';
import { View, Text, StyleSheet } from 'react-native';
import dayjs from 'dayjs';
import { Expense } from '@/models/finance';
import { useTheme } from '@/theme';

interface Props {
  data: Expense[];
}

const TransactionList = ({ data }: Props) => {
  const { colors } = useTheme();
  return (
    <FlashList
      data={data}
      keyExtractor={item => item.id}
      estimatedItemSize={68}
      renderItem={({ item }) => (
        <View style={[styles.row, { borderBottomColor: colors.card }]}> 
          <View>
            <Text style={[styles.merchant, { color: colors.textPrimary }]}>{item.merchant}</Text>
            <Text style={[styles.note, { color: colors.textSecondary }]}>
              {dayjs(item.occurredAt).format('MMM D | h:mma')}
            </Text>
          </View>
          <Text style={[styles.amount, { color: colors.textPrimary }]}>-${item.amount.toFixed(2)}</Text>
        </View>
      )}
    />
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1 },
  merchant: { fontSize: 16, fontWeight: '600' },
  note: { fontSize: 12 },
  amount: { fontSize: 16, fontWeight: '600' }
});

export default TransactionList;
