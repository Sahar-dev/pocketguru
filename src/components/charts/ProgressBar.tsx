import { View, StyleSheet } from 'react-native';
import { useTheme } from '@/theme';

interface Props {
  progress: number; // 0-1
  height?: number;
}

const ProgressBar = ({ progress, height = 8 }: Props) => {
  const { colors } = useTheme();
  return (
    <View style={[styles.track, { backgroundColor: colors.mutedCard, height }]}>
      <View
        style={[
          styles.fill,
          {
            backgroundColor: colors.accent,
            width: `${Math.min(1, Math.max(0, progress)) * 100}%`
          }
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    borderRadius: 999,
    overflow: 'hidden'
  },
  fill: {
    height: '100%'
  }
});

export default ProgressBar;
