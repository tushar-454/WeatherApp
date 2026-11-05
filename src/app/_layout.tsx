import '../../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TemperatureUnitProvider } from '@/state/TemperatureUnitProvider';
import { FavoritesProvider } from '@/state/FavoritesProvider';

export const unstable_settings = { anchor: 'index' };

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <TemperatureUnitProvider>
        <FavoritesProvider>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#224966' }, gestureEnabled: true }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="weather/[id]" />
          </Stack>
        </FavoritesProvider>
      </TemperatureUnitProvider>
    </SafeAreaProvider>
  );
}
