import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { AppIcon } from '../components/ui/AppIcon';
import { LoginScreen } from '../features/auth/LoginScreen';
import { BookingsScreen } from '../features/bookings/BookingsScreen';
import { DiscoverScreen } from '../features/destinations/DiscoverScreen';
import { ShopScreen } from '../features/marketplace/ShopScreen';
import { ProfileScreen } from '../features/profile/ProfileScreen';
import { LiveTourScreen } from '../features/tours/LiveTourScreen';
import { useAppTheme } from '../theme/ThemeProvider';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs() {
  const { colors } = useAppTheme();
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.bgSurface,
          borderTopColor: colors.borderDefault,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
      }}
    >
      <Tab.Screen
        name="Discover"
        component={DiscoverScreen}
        options={{
          tabBarLabel: t('nav.discover'),
          tabBarIcon: ({ color, size }) => <AppIcon name="compass" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Bookings"
        component={BookingsScreen}
        options={{
          tabBarLabel: t('nav.bookings'),
          tabBarIcon: ({ color, size }) => <AppIcon name="calendar" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Shop"
        component={ShopScreen}
        options={{
          tabBarLabel: t('nav.marketplace'),
          tabBarIcon: ({ color, size }) => <AppIcon name="shoppingCart" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: t('nav.profile'),
          tabBarIcon: ({ color, size }) => <AppIcon name="users" color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { colors } = useAppTheme();

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.bgSurface },
          headerTintColor: colors.textPrimary,
        }}
      >
        <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="LiveTour" component={LiveTourScreen} options={{ title: 'Virtual Tour' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
