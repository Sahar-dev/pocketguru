import { View, Text, StyleSheet } from 'react-native';
import { VictoryPie } from 'victory-native';
import { useTheme } from '@/theme';

interface Props {
  percent: number;
  size?: number;
}

const ProgressDonut = ({ percent, size = 120 }: Props) => {
  const { colors } = useTheme();
  return (
    <View style={{ width: size, height: size }}>
      <VictoryPie
        standalone
        colorScale={[colors.accent, colors.card]}
        innerRadius={size / 2 - 18}
        data={[
          { x: 1, y: Math.min(percent, 100) },
          { x: 2, y: Math.max(0, 100 - percent) }
        ]}
        width={size}
        height={size}
        labels={() => null}
      />
      <View style={styles.center}>
        <Text style={[styles.value, { color: colors.textPrimary }]}>{percent.toFixed(0)}%</Text>
        <Text style={[styles.caption, { color: colors.textSecondary }]}>Used</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  center: { position: 'absolute', top: '40%', left: 0, right: 0, alignItems: 'center' },
  value: { fontSize: 20, fontWeight: '600' },
  caption: { fontSize: 12 }
});

export default ProgressDonut;
