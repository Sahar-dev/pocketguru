import { FlatList, View, Text, StyleSheet } from 'react-native';
import { FINANCIAL_TIPS } from '@/data/tips';
import { useTheme } from '@/theme';

const FinancialTipsCarousel = () => {
  const { colors } = useTheme();
  return (
    <FlatList
      horizontal
      showsHorizontalScrollIndicator={false}
      data={FINANCIAL_TIPS}
      keyExtractor={tip => tip.id}
      contentContainerStyle={{ paddingVertical: 4 }}
      renderItem={({ item }) => (
        <View style={[styles.card, { backgroundColor: colors.card }]}> 
          <Text style={[styles.title, { color: colors.textPrimary }]}>{item.title}</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>{item.body}</Text>
        </View>
      )}
    />
  );
};

const styles = StyleSheet.create({
  card: { width: 220, borderRadius: 16, padding: 16, marginRight: 12 },
  title: { fontWeight: '700', marginBottom: 8 },
  body: { fontSize: 13 }
});

export default FinancialTipsCarousel;
