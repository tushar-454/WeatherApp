import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import type { WeatherCondition } from '@/types/weather';

export function WeatherConditionIcon({ condition, size = 28 }: { condition: WeatherCondition; size?: number }) {
  if ((condition === 'partly-cloudy' || condition === 'partly-cloudy-night')) return (
    <View accessible={false} style={{ width: size + 5, height: size + 4 }}>
      <Ionicons name={condition === 'partly-cloudy-night' ? 'moon' : 'sunny'} size={size * 0.8} color="#ffdc46" style={{ position: 'absolute', right: 0, top: 0 }} />
      <Ionicons name="cloud" size={size * 0.86} color="#f7fbff" style={{ position: 'absolute', left: 0, bottom: 0 }} />
    </View>
  );
  return <Ionicons accessible={false} name={condition === 'sunny' ? 'sunny' : condition === 'clear' ? 'moon' : condition === 'rain' ? 'rainy' : condition === 'snow' ? 'snow' : condition === 'thunderstorm' ? 'thunderstorm' : condition === 'fog' ? 'reorder-four-outline' : condition === 'unknown' ? 'help-outline' : 'cloud'} size={size} color={condition === 'sunny' || condition === 'clear' ? '#ffdc46' : '#f0f6ff'} />;
}
