import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';

import { useFavorites } from '@/state/FavoritesProvider';
import { useTemperatureUnit } from '@/state/TemperatureUnitProvider';

export function AppStartup({ children }: { children: ReactNode }) {
  const { status } = useFavorites();
  const { ready } = useTemperatureUnit();
  const splashHidden = useRef(false);
  const [hasLayout, setHasLayout] = useState(false);

  // A failed Favorites read must reveal the existing recovery UI as well.
  // Forecast hydration and network refresh continue independently in the provider.
  useEffect(() => {
    if (!ready || status === 'loading' || !hasLayout || splashHidden.current) return;
    splashHidden.current = true;
    SplashScreen.hide();
  }, [ready, status, hasLayout]);

  // Mount navigation immediately beneath the splash; keep it alive on retries.
  return (
    <View
      style={{ flex: 1, backgroundColor: '#224966' }}
      onLayout={() => setHasLayout(true)}>
      {children}
    </View>
  );
}
