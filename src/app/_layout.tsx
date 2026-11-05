import '../../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';

import { TemperatureUnitProvider } from '@/state/TemperatureUnitProvider';
import { FavoritesProvider } from '@/state/FavoritesProvider';
import { AppStartup } from '@/components/AppStartup';

void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 400, fade: true });

export const unstable_settings = { anchor: 'index' };

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <TemperatureUnitProvider>
        <FavoritesProvider>
          <AppStartup>
            <StatusBar style="light" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#224966' }, gestureEnabled: true }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="weather/[id]" />
            </Stack>
          </AppStartup>
        </FavoritesProvider>
      </TemperatureUnitProvider>
    </SafeAreaProvider>
  );
}
