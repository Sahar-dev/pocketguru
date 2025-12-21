import NetInfo from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/theme';

const OfflineBanner = () => {
  const [isOffline, setOffline] = useState(false);
  const { colors } = useTheme();

  useEffect(() => {
    const unsub = NetInfo.addEventListener(state => setOffline(!state.isConnected));
    return () => unsub();
  }, []);

  if (!isOffline) return null;

  return (
    <View style={[styles.banner, { backgroundColor: colors.warning }]}> 
      <Text style={styles.text}>Offline mode - changes sync when you reconnect.</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: { padding: 8, alignItems: 'center' },
  text: { color: '#1f2933', fontWeight: '600' }
});

export default OfflineBanner;
