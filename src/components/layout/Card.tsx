import { PropsWithChildren } from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { useTheme } from '@/theme';

type CardTone = 'default' | 'muted' | 'highlight';

interface Props {
  tone?: CardTone;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}

const toneBackground = (tone: CardTone, colors: ReturnType<typeof useTheme>['colors']) => {
  switch (tone) {
    case 'muted':
      return colors.mutedCard;
    case 'highlight':
      return colors.brand;
    default:
      return colors.card;
  }
};

const Card = ({ children, tone = 'default', padded = true, style }: PropsWithChildren<Props>) => {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: toneBackground(tone, colors), padding: padded ? 18 : 0 },
        style
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    marginBottom: 16
  }
});

export default Card;
