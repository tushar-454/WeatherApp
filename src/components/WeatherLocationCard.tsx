import { memo } from 'react';
import { router } from 'expo-router';
import { Keyboard, Pressable, Text, View } from 'react-native';
import type { WeatherLocation } from '@/data/weather';
import { formatTemperature as temp } from '@/utils/weather';
import { WeatherBackground } from './WeatherBackground';

export const WeatherLocationCard = memo(function WeatherLocationCard({ location }: { location: WeatherLocation }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${location.city}, ${temp(location.temperature)} Fahrenheit, ${location.condition}. View forecast`}
      onPress={() => { Keyboard.dismiss(); router.push({ pathname: '/weather/[id]', params: { id: location.id } }); }}
      style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] })}
      className="mb-3 overflow-hidden rounded-[20px]"
    >
      <WeatherBackground type={location.backgroundType} clearSky={location.conditionType === 'sunny'} card />
      <View className="min-h-[112px] justify-between px-4 py-3">
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1 pt-0.5">
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} className="text-[23px] font-semibold tracking-[-0.5px] text-white">{location.city}</Text>
            <Text className="text-[13px] font-medium text-white">{location.id === 'cupertino' ? 'My Location' : location.localTime}</Text>
          </View>
          <Text className="text-[49px] font-light leading-[53px] tracking-[-2px] text-white">{temp(location.temperature)}</Text>
        </View>
        <View className="mt-3 flex-row items-end justify-between gap-2">
          <Text className="flex-1 text-[13px] text-white/95">{location.condition}</Text>
          <Text className="text-[13px] font-medium text-white">H:{temp(location.high)}  L:{temp(location.low)}</Text>
        </View>
      </View>
    </Pressable>
  );
});
