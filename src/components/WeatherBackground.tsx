import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import type { BackgroundType } from '@/types/weather';

const palettes: Record<BackgroundType, readonly [string, string, string]> = {
  day: ['rgba(91,145,191,0.08)', 'rgba(34,116,181,0.2)', 'rgba(39,119,184,0.4)'],
  haze: ['rgba(97,125,143,0.35)', 'rgba(75,126,161,0.55)', 'rgba(58,110,151,0.65)'],
  night: ['rgba(14,24,52,0.8)', 'rgba(23,30,61,0.88)', 'rgba(24,32,58,0.94)'],
  rain: ['rgba(24,42,60,0.65)', 'rgba(23,38,56,0.83)', 'rgba(14,31,48,0.94)'],
};

export function WeatherBackground({ type = 'day', card = false, clearSky = false }: { type?: BackgroundType; card?: boolean; clearSky?: boolean }) {
  return (
    <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
      <Image source={require('../../assets/images/weather-sky.webp')} contentFit="cover" contentPosition={card ? clearSky ? 'bottom' : type === 'haze' ? 'center' : 'top' : 'center'} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={palettes[type]} style={StyleSheet.absoluteFill} />
    </View>
  );
}
