import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { useTheme } from '@/theme';

interface Props {
  label: string;
  value: string;
  delta?: string;
  icon?: string;
  variant?: 'default' | 'primary' | 'muted';
}

const StatCard = ({ label, value, delta, icon, variant = 'default' }: Props) => {
  const { colors } = useTheme();
  const background =
    variant === 'primary' ? colors.accent : variant === 'muted' ? colors.mutedCard : colors.card;
  const textColor = variant === 'primary' ? '#1b2939' : colors.textPrimary;
  const metaColor = variant === 'primary' ? colors.surface : colors.textSecondary;
  const accentColor = variant === 'primary' ? colors.brand : colors.accent;

  return (
    <View style={[styles.card, { backgroundColor: background }]}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: metaColor }]}>{label}</Text>
        {icon ? <Icon name={icon} size={18} color={metaColor} /> : null}
      </View>
      <Text style={[styles.value, { color: textColor }]}>{value}</Text>
      {delta ? <Text style={[styles.delta, { color: accentColor }]}>{delta}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 18, minWidth: 0 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.8 },
  value: { fontSize: 24, fontWeight: '600', marginTop: 6 },
  delta: { fontSize: 13, marginTop: 4 }
});

export default StatCard;
