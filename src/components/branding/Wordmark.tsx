import { View, StyleSheet, ViewStyle } from 'react-native';
import WordmarkSvg from '../../../full-name.svg';

interface Props {
  width?: number;
  height?: number;
  style?: ViewStyle;
}

const Wordmark = ({ width = 180, height = 40, style }: Props) => {
  return (
    <View style={[styles.container, style]}>
      <WordmarkSvg width={width} height={height} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start'
  }
});

export default Wordmark;
