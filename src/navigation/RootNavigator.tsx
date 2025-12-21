import { DarkTheme as NavigationDarkTheme, DefaultTheme as NavigationLightTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useMemo } from 'react';
import { StyleSheet, View, Text, Platform } from 'react-native';
import DashboardScreen from '@/screens/DashboardScreen';
import ExpensesScreen from '@/screens/ExpensesScreen';
import BudgetScreen from '@/screens/BudgetScreen';
import GoldTrackerScreen from '@/screens/GoldTrackerScreen';
import SettingsScreen from '@/screens/SettingsScreen';
import IncomeScreen from '@/screens/IncomeScreen';
import SavingsScreen from '@/screens/SavingsScreen';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '@/theme';

const Tab = createBottomTabNavigator();

// Brand colors from logo
const brandBlue = '#3B5998';
const brandCoral = '#E67A7A';
const brandGold = '#E6A64D';
const brandMint = '#4ECDC4';

const RootNavigator = () => {
  const { colors, resolved } = useTheme();
  const isDark = resolved === 'dark';

  const navTheme = useMemo(() => {
    const base = isDark ? NavigationDarkTheme : NavigationLightTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: brandBlue,
        background: isDark ? '#111827' : '#F8F9FC',
        card: isDark ? '#1F2937' : '#FFFFFF',
        text: isDark ? '#F9FAFB' : '#1A1F36',
        border: isDark ? 'rgba(255,255,255,0.1)' : '#E8EBF2',
        notification: brandBlue
      }
    };
  }, [isDark]);

  const tabBarBg = isDark ? '#1F2937' : '#FFFFFF';
  const activeColor = brandBlue;
  const inactiveColor = isDark ? '#9CA3AF' : '#8B93A7';

  return (
    <NavigationContainer theme={navTheme}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarShowLabel: true,
          tabBarActiveTintColor: activeColor,
          tabBarInactiveTintColor: inactiveColor,
          tabBarStyle: {
            backgroundColor: tabBarBg,
            borderTopWidth: 0,
            height: Platform.OS === 'ios' ? 88 : 70,
            paddingBottom: Platform.OS === 'ios' ? 28 : 12,
            paddingTop: 8,
            paddingHorizontal: 8,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 20
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
            marginTop: 4
          },
          tabBarIcon: ({ color, focused }) =>
            renderIcon(route.name, color, focused, isDark)
        })}
      >
        <Tab.Screen
          name="Income"
          component={IncomeScreen}
          options={{
            tabBarLabel: 'Income'
          }}
        />
        <Tab.Screen
          name="Expenses"
          component={ExpensesScreen}
          options={{
            tabBarLabel: 'Expenses'
          }}
        />
        <Tab.Screen
          name="Home"
          component={DashboardScreen}
          options={{
            tabBarLabel: 'Home'
          }}
        />
        <Tab.Screen
          name="Budgets"
          component={SavingsScreen}
          options={{
            tabBarLabel: 'Budgets'
          }}
        />
        <Tab.Screen
          name="Gold"
          component={GoldTrackerScreen}
          options={{
            tabBarLabel: 'Gold'
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

const getIconConfig = (route: string) => {
  switch (route) {
    case 'Home':
      return {
        icon: 'home',
        type: 'material',
        color: '#FFFFFF',
        bgGradient: [brandBlue, '#4A69BD']
      };
    case 'Income':
      return {
        icon: 'attach-money',
        type: 'material',
        color: brandMint,
        bgColor: 'rgba(78, 205, 196, 0.15)'
      };
    case 'Expenses':
      return {
        icon: 'receipt-long',
        type: 'material',
        color: brandCoral,
        bgColor: 'rgba(230, 122, 122, 0.15)'
      };
    case 'Budgets':
      return {
        icon: 'pie-chart',
        type: 'material',
        color: '#8B5CF6',
        bgColor: 'rgba(139, 92, 246, 0.15)'
      };
    case 'Gold':
      return {
        icon: 'auto-awesome',
        type: 'material',
        color: brandGold,
        bgColor: 'rgba(230, 166, 77, 0.15)'
      };
    default:
      return {
        icon: 'help-outline',
        type: 'material',
        color: '#8B93A7',
        bgColor: 'rgba(139, 147, 167, 0.15)'
      };
  }
};

const renderIcon = (route: string, color: string, focused: boolean, isDark: boolean) => {
  const config = getIconConfig(route);

  // Home button - special floating design
  if (route === 'Home') {
    return (
      <View style={styles.homeButtonContainer}>
        <View style={[
          styles.homeButton,
          {
            backgroundColor: brandBlue,
            shadowColor: brandBlue,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 8
          }
        ]}>
          <MaterialIcons
            name="home"
            color="#FFFFFF"
            size={28}
          />
        </View>
      </View>
    );
  }

  // Regular tabs
  const IconComponent = config.type === 'material' ? MaterialIcons : MaterialCommunityIcons;

  return (
    <View style={styles.iconContainer}>
      <View
        style={[
          styles.iconWrapper,
          {
            backgroundColor: focused ? config.bgColor : 'transparent'
          }
        ]}
      >
        <IconComponent
          name={config.icon}
          color={focused ? config.color : color}
          size={24}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center'
  },
  homeButtonContainer: {
    position: 'absolute',
    top: -28,
    alignItems: 'center',
    justifyContent: 'center'
  },
  homeButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF'
  }
});

export default RootNavigator;