import { useNow } from '@/hooks/useNow';
import { memo } from 'react';
import { router } from 'expo-router';
import { Keyboard, Pressable, Text, View } from 'react-native';
import type { Location } from '@/types/weather';
import { useWeather } from '@/hooks/useWeather';
import { formatTemperature as temp } from '@/utils/temperature';
import { useTemperatureUnit } from '@/state/TemperatureUnitProvider';
import { TemperatureText, TemperatureHighLow } from './TemperatureText';
import { formatLocalTime } from '@/services/weatherMapper';
import { locationRoute } from '@/services/locationRoute';
import { WeatherBackground } from './WeatherBackground';
import { WeatherSkeleton } from './WeatherSkeleton';
export function FavoriteCardSkeleton() {
  return <View testID="favorite-card-skeleton" accessibilityLabel="Loading favorite weather" className="mb-3 h-[112px] overflow-hidden rounded-[20px] bg-white/10"><View className="flex-row justify-between p-4"><View className="gap-3"><WeatherSkeleton width={125} height={25} /><WeatherSkeleton width={50} height={13} /></View><WeatherSkeleton width={64} height={50} /></View><View className="absolute bottom-3 left-4 right-4 flex-row justify-between"><WeatherSkeleton width={90} height={13} /><WeatherSkeleton width={80} height={13} /></View></View>;
}
export const WeatherLocationCard = memo(function WeatherLocationCard({ location }: { location: Location }) {
  const now = useNow();
  const { unit, ready } = useTemperatureUnit();
  const { data, error, loading, retry } = useWeather(location);
  const initialLoading = !data && !error;
  return (
    <View className="mb-3 overflow-hidden rounded-[20px]">
      <Pressable testID={`favorite-card-${location.id}`} accessibilityRole="button" accessibilityLabel={`${location.name}, ${data ? `${ready ? temp(data.temperature, unit) : 'Loading temperature'}, ${data.condition}.` : 'Weather unavailable.'} View forecast`}
        onPress={() => { Keyboard.dismiss(); router.push(locationRoute(location)); }}
        style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] })}
        className="overflow-hidden rounded-[20px]">
        <WeatherBackground type={data?.backgroundType ?? 'haze'} clearSky={data?.conditionType === 'sunny'} card />
        <View className="h-[112px] justify-between px-4 py-3">
          <View className="flex-row items-start justify-between gap-2">
            <View className="flex-1 pt-0.5">
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} className="text-[23px] font-semibold tracking-[-0.5px] text-white">{location.name}</Text>
              <Text numberOfLines={1} className="text-[13px] font-medium text-white">{error && data ? 'Saved forecast · Tap to retry' : data ? formatLocalTime(now / 1000, data.timezone) : location.country}</Text>
            </View>
            {initialLoading ? <WeatherSkeleton width={64} height={53} /> : <TemperatureText value={data?.temperature} size="card" />}
          </View>
          <View className="flex-row items-end justify-between gap-2">
            {error ? <View className="flex-1" /> : initialLoading ? <WeatherSkeleton width={100} height={16} /> : <Text numberOfLines={1} className="flex-1 text-[13px] text-white/95">{data?.condition}</Text>}
            {initialLoading ? <WeatherSkeleton width={86} height={16} /> : <TemperatureHighLow high={data?.high} low={data?.low} />}
          </View>
        </View>
      </Pressable>
      {error && <Pressable onPress={() => void retry()} accessibilityRole="button" accessibilityLabel={`Retry weather for ${location.name}`} className="absolute bottom-0 left-4 right-[105px] min-h-11 justify-center"><Text numberOfLines={1} className="text-[13px] text-white">{loading ? 'Updating…' : data ? 'Saved weather · Retry' : 'Weather unavailable · Retry'}</Text></Pressable>}
    </View>
  );
});
