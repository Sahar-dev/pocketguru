import 'react-native-get-random-values';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import OfflineBanner from '@/components/feedback/OfflineBanner';
import BiometricGate from '@/components/security/BiometricGate';
import { ThemeProvider } from '@/theme';
import RootNavigator from '@/navigation/RootNavigator';
import { AppProviders } from '@/providers/AppProviders';
import FeatherIcon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

FeatherIcon.loadFont();
MaterialCommunityIcons.loadFont();

const App = () => (
  <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaProvider>
      <AppProviders>
        <ThemeProvider>
          <BiometricGate>
            <OfflineBanner />
            <RootNavigator />
          </BiometricGate>
        </ThemeProvider>
      </AppProviders>
    </SafeAreaProvider>
  </GestureHandlerRootView>
);

export default App;
