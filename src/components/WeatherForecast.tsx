import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, Text, View } from 'react-native';
import type { PropsWithChildren } from 'react';
import type { WeatherLocation } from '@/data/weather';
import { formatTemperature as temp, getForecastBounds, getTemperatureRange } from '@/utils/weather';
import { WeatherConditionIcon } from './WeatherConditionIcon';

export function ForecastPanel({ children }: PropsWithChildren) {
  return <View className="mb-3 overflow-hidden rounded-[18px] bg-[#145c9b]/40">{children}</View>;
}

export function HourlyForecast({ location }: { location: WeatherLocation }) {
  return (
    <ForecastPanel>
      <Text className="mx-4 border-b border-white/15 py-3 text-[14px] leading-5 text-white">{location.summary}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: 14, paddingTop: 10 }} accessibilityLabel="Hourly forecast">
        {location.hourlyForecast.map((hour, index) => (
          <View key={`${index}-${hour.hour}`} className="w-[63px] items-center gap-4">
            <Text className="text-[14px] font-medium text-white">{hour.hour}</Text>
            <View className="h-8 items-center justify-center"><WeatherConditionIcon condition={hour.conditionType} size={27} /></View>
            <Text className="text-[20px] font-medium text-white">{temp(hour.temperature)}</Text>
          </View>
        ))}
      </ScrollView>
    </ForecastPanel>
  );
}

export function WeeklyForecast({ location }: { location: WeatherLocation }) {
  const { min, max } = getForecastBounds(location.weeklyForecast);
  return (
    <ForecastPanel>
      <View className="mx-4 flex-row items-center gap-1.5 border-b border-white/15 py-3">
        <Ionicons name="calendar-outline" size={13} color="#c0d8ee" />
        <Text className="text-[11px] font-medium text-[#c0d8ee]">10-DAY FORECAST</Text>
      </View>
      <View className="px-4">
        {location.weeklyForecast.map((day, index) => {
          const range = getTemperatureRange(day.low, day.high, min, max);
          const current = getTemperatureRange(location.temperature, location.temperature, min, max).left;
          return (
            <View key={`${index}-${day.day}`} accessible accessibilityLabel={`${day.day}, ${day.conditionType.replace('-', ' ')}, low ${day.low}, high ${day.high} Fahrenheit`} className={`min-h-[51px] flex-row items-center gap-2 ${index === location.weeklyForecast.length - 1 ? '' : 'border-b border-white/15'}`}>
              <Text className="w-[55px] text-[19px] font-medium text-white">{day.day}</Text>
              <View className="w-8 items-center"><WeatherConditionIcon condition={day.conditionType} size={25} /></View>
              <Text className="w-[37px] text-right text-[19px] text-[#bfdcf2]" style={{ fontVariant: ['tabular-nums'] }}>{temp(day.low)}</Text>
              <View className="mx-1 h-1 flex-1 rounded-full bg-[#205a86]/70">
                <LinearGradient colors={['#b6d94b', '#ffcf3a', '#ff963e']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', height: 4, borderRadius: 3, left: `${range.left * 100}%`, width: `${range.width * 100}%` }} />
                {index === 0 && <View style={{ position: 'absolute', left: `${current * 100}%`, top: -1, width: 6, height: 6, marginLeft: -3, borderRadius: 3, backgroundColor: 'white', borderWidth: 1, borderColor: '#5d91b6' }} />}
              </View>
              <Text className="w-[34px] text-right text-[19px] text-white" style={{ fontVariant: ['tabular-nums'] }}>{temp(day.high)}</Text>
            </View>
          );
        })}
      </View>
    </ForecastPanel>
  );
}
