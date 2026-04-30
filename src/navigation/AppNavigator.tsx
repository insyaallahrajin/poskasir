import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import { useAuthStore } from '@/stores/authStore';
import { RootStackParamList, MainTabParamList } from '@/types';
import { COLORS } from '@/utils/theme';

// Auth Screens
import LoginScreen from '@/screens/auth/LoginScreen';

// Main Screens
import POSScreen from '@/screens/pos/POSScreen';
import ProductsNavigator from '@/screens/products/ProductsNavigator';
import OrdersNavigator from '@/screens/orders/OrdersNavigator';
import ReportsScreen from '@/screens/reports/ReportsScreen';
import SettingsScreen from '@/screens/settings/SettingsScreen';

const RootStack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// ─── Main Tab Navigator ───────────────────────────────────────
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          paddingBottom: 6,
          paddingTop: 6,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, string> = {
            POS: 'point-of-sale',
            Products: 'inventory-2',
            Orders: 'receipt-long',
            Reports: 'bar-chart',
            Settings: 'settings',
          };
          return (
            <MaterialIcons
              name={icons[route.name] ?? 'circle'}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="POS" component={POSScreen} options={{ title: 'Kasir' }} />
      <Tab.Screen name="Products" component={ProductsNavigator} options={{ title: 'Produk' }} />
      <Tab.Screen name="Orders" component={OrdersNavigator} options={{ title: 'Transaksi' }} />
      <Tab.Screen name="Reports" component={ReportsScreen} options={{ title: 'Laporan' }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: 'Pengaturan' }} />
    </Tab.Navigator>
  );
}

// ─── Root Navigator ───────────────────────────────────────────
export default function AppNavigator() {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);

  return (
    <NavigationContainer>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <RootStack.Screen name="Auth" component={LoginScreen} />
        ) : (
          <RootStack.Screen name="Main" component={MainTabs} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}
