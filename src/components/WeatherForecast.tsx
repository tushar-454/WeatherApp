import { useNow } from '@/hooks/useNow';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, Text, View } from 'react-native';
import type { PropsWithChildren } from 'react';
import type { WeatherLocation } from '@/types/weather';
import { formatTemperature as temp, getForecastBounds, getTemperatureRange } from '@/utils/weather';
import { localDate, visibleHourly } from '@/services/weatherMapper';
import { WeatherConditionIcon } from './WeatherConditionIcon';
import { WeatherSkeleton } from './WeatherSkeleton';
export function ForecastPanel({ children, testID }: PropsWithChildren<{ testID?: string }>) {
  return <View testID={testID} className="mb-3 overflow-hidden rounded-[18px] bg-[#145c9b]/40">{children}</View>;
}
export function HourlyForecast({ location, loading }: { location?: WeatherLocation; loading?: boolean }) {
  const now = useNow();
  const hours = location ? visibleHourly(location, now) : Array.from({ length: 24 }, () => null);
  return <ForecastPanel testID="hourly-panel">
    <View className="mx-4 h-11 justify-center border-b border-white/15">{loading ? <WeatherSkeleton width={235} height={16} /> : <Text numberOfLines={1} className="text-[14px] leading-5 text-white">{location?.summary ?? 'Hourly forecast unavailable'}</Text>}</View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 10, height: 130, paddingBottom: 14, paddingTop: 10 }} accessibilityLabel="Hourly forecast">
      {hours.map((hour, index) => <View key={hour?.time ?? `hour-${index}`} className="w-[63px] items-center gap-4">
        {loading ? <WeatherSkeleton width={28} height={17} /> : <Text className="text-[14px] font-medium text-white">{hour?.hour ?? '—'}</Text>}
        <View className="h-8 items-center justify-center">{loading ? <WeatherSkeleton width={30} height={27} /> : <WeatherConditionIcon condition={hour?.conditionType ?? 'unknown'} size={27} />}</View>
        {loading ? <WeatherSkeleton width={34} height={24} /> : <Text className="text-[20px] font-medium text-white">{temp(hour?.temperature)}</Text>}
      </View>)}
    </ScrollView>
  </ForecastPanel>;
}
export function WeeklyForecast({ location, loading }: { location?: WeatherLocation; loading?: boolean }) {
  const now = useNow();
  const { min, max } = getForecastBounds(location?.weeklyForecast ?? []);
  const days = location?.weeklyForecast ?? Array.from({ length: 7 }, () => null);
  const today = location ? localDate(now / 1000, location.timezone) : '';
  return <ForecastPanel testID="weekly-panel">
    <View className="mx-4 h-10 flex-row items-center gap-1.5 border-b border-white/15"><Ionicons name="calendar-outline" size={13} color="#c0d8ee" /><Text className="text-[11px] font-medium text-[#c0d8ee]">7-DAY FORECAST</Text></View>
    <View className="px-4">{days.map((day, index) => {
      const range = getTemperatureRange(day?.low ?? null, day?.high ?? null, min, max);
      const current = getTemperatureRange(location?.temperature ?? null, location?.temperature ?? null, min, max).left;
      const label = day?.date === today ? 'Today' : day ? new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day.date}T12:00:00Z`)) : '—';
      return <View key={day?.date ?? `day-${index}`} className={`h-[51px] flex-row items-center gap-2 ${index === 6 ? '' : 'border-b border-white/15'}`}>
        <View className="w-[55px]">{loading ? <WeatherSkeleton width={42} height={20} /> : <Text className="text-[19px] font-medium text-white">{label}</Text>}</View>
        <View className="w-8 items-center">{loading ? <WeatherSkeleton width={25} height={25} /> : <WeatherConditionIcon condition={day?.conditionType ?? 'unknown'} size={25} />}</View>
        <View className="w-[37px] items-end">{loading ? <WeatherSkeleton width={30} height={20} /> : <Text className="text-[19px] text-[#bfdcf2]" style={{ fontVariant: ['tabular-nums'] }}>{temp(day?.low)}</Text>}</View>
        <View className="mx-1 h-1 flex-1 rounded-full bg-[#205a86]/70">
          {loading ? <View className="h-1 rounded-full bg-white/20" /> : <LinearGradient colors={['#b6d94b', '#ffcf3a', '#ff963e']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', height: 4, borderRadius: 3, left: `${range.left * 100}%`, width: `${range.width * 100}%` }} />}
          {day?.date === today && location?.temperature != null && range.width > 0 && <View style={{ position: 'absolute', left: `${current * 100}%`, top: -1, width: 6, height: 6, marginLeft: -3, borderRadius: 3, backgroundColor: 'white', borderWidth: 1, borderColor: '#5d91b6' }} />}
        </View>
        <View className="w-[34px] items-end">{loading ? <WeatherSkeleton width={30} height={20} /> : <Text className="text-[19px] text-white" style={{ fontVariant: ['tabular-nums'] }}>{temp(day?.high)}</Text>}</View>
      </View>;
    })}</View>
  </ForecastPanel>;
}
