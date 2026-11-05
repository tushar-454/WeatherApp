import { useNow } from '@/hooks/useNow';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TemperatureText, TemperatureHighLow } from '@/components/TemperatureText';
import { useTemperatureUnit } from '@/state/TemperatureUnitProvider';
import { temperatureSuffix } from '@/utils/temperature';
import { WeatherBackground } from '@/components/WeatherBackground';
import { ForecastPanel, HourlyForecast, WeeklyForecast } from '@/components/WeatherForecast';
import { WeatherSkeleton } from '@/components/WeatherSkeleton';
import { useFavorites } from '@/state/FavoritesProvider';
import { useWeather } from '@/hooks/useWeather';
import { locationFromParams } from '@/services/locationRoute';
import { lookupLocation } from '@/services/geocoding';
import { isAbort } from '@/services/http';
import { legacyLocations } from '@/data/legacyLocations';
import type { Location } from '@/types/weather';
function goBack() { if (router.canGoBack()) router.back(); else router.replace('/'); }
function InfoTile({ title, icon, value, description, loading }: { title: string; icon: 'thermometer-outline' | 'water-outline'; value: ReactNode; description: string; loading: boolean }) {
  return <View className="flex-1"><ForecastPanel testID={`info-${title}`}><View className="h-[146px] p-4"><View className="flex-row items-center gap-1"><Ionicons name={icon} size={14} color="#c0d8ee" /><Text className="text-[11px] font-medium text-[#c0d8ee]">{title}</Text></View><View className="mt-2 h-10 justify-center">{loading ? <WeatherSkeleton width={70} height={34} /> : <View>{typeof value === 'string' ? <Text className="text-[32px] text-white">{value}</Text> : value}</View>}</View><View className="mt-1 h-9">{loading ? <WeatherSkeleton width={100} height={14} /> : <Text numberOfLines={2} className="text-[13px] text-white/90">{description}</Text>}</View></View></ForecastPanel></View>;
}
export default function WeatherDetailsScreen() {
  const now = useNow();
  const { unit, ready } = useTemperatureUnit();
  const params = useLocalSearchParams<Record<string, string | string[]>>();
  const id = typeof params.id === 'string' ? params.id : '';
  const serializedParams = JSON.stringify(params);
  const routeLocation = useMemo(() => locationFromParams(JSON.parse(serializedParams)), [serializedParams]);
  const { locations, isFavorite, toggleFavorite, status, saveError, reload, retrySave } = useFavorites();
  const knownLocation = locations.find(location => location.id === id) ?? routeLocation ?? legacyLocations[id];
  const [lookup, setLookup] = useState<{ id: string; location?: Location; error?: string }>({ id: '' });
  const [lookupAttempt, setLookupAttempt] = useState(0);
  useEffect(() => {
    if (knownLocation || !id || status === 'loading') return;
    const controller = new AbortController();
    void lookupLocation(id, controller.signal).then(location => { if (!controller.signal.aborted) setLookup({ id, location }); }).catch(error => { if (!isAbort(error) && !controller.signal.aborted) setLookup({ id, error: error instanceof Error ? error.message : 'Location is unavailable. Please retry.' }); });
    return () => controller.abort();
  }, [id, knownLocation, status, lookupAttempt]);
  const location = knownLocation ?? (lookup.id === id ? lookup.location : undefined);
  const { data, loading, error, updatedAt, retry } = useWeather(location);
  const lookupError = lookup.id === id ? lookup.error : undefined;
  const failure = error ?? lookupError ?? (!id ? 'This location link is invalid. Search for the city again.' : undefined);
  const initialLoading = !data && !failure;
  const insets = useSafeAreaInsets();
  const favorited = location ? isFavorite(location.id) : false;
  const [refreshing, setRefreshing] = useState(false);
  const stale = !!data && (!!failure || now - (updatedAt ?? 0) >= 15 * 60 * 1000);
  async function refresh() { setRefreshing(true); try { await retry(); } finally { setRefreshing(false); } }
  function retryAll() {
    if (status === 'error') void reload();
    if (location) void retry(); else { setLookup({ id }); setLookupAttempt(value => value + 1); }
  }
  const feelsLikeDescription = data?.feelsLike == null || data.temperature == null ? 'Measurement unavailable.' : Math.abs(data.feelsLike - data.temperature) < 3 * 5 / 9 ? 'Similar to the actual temperature.' : data.feelsLike > data.temperature ? 'Feels warmer than the actual temperature.' : 'Feels cooler than the actual temperature.';
  return <View className="flex-1 bg-[#438dc5]">
    <WeatherBackground type={data?.backgroundType} />
    <View className="mx-auto w-full max-w-[600px] flex-1" style={{ paddingTop: insets.top }}>
      <View className="h-11 flex-row items-center justify-between px-3">
        <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Back to weather locations" className="h-11 w-11 items-center justify-center rounded-full bg-[#15517f]/25"><Ionicons name="chevron-back" size={27} color="white" /></Pressable>
        <Pressable disabled={!location || status !== 'ready'} onPress={() => location && toggleFavorite(location)} accessibilityRole="button" accessibilityLabel={`${favorited ? 'Remove' : 'Add'} ${location?.name ?? 'location'} ${favorited ? 'from' : 'to'} favorites`} accessibilityState={{ selected: favorited, disabled: !location || status !== 'ready' }} className="h-11 w-11 items-center justify-center rounded-full bg-[#15517f]/25" style={{ opacity: location && status === 'ready' ? 1 : 0.5 }}><Ionicons name={favorited ? 'heart' : 'heart-outline'} size={27} color={favorited ? '#ff8fa8' : 'white'} /></Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor="white" colors={['#ffffff']} />} contentContainerStyle={{ paddingHorizontal: 15, paddingBottom: Math.max(insets.bottom, 20) }}>
        <View testID="forecast-header" className="items-center pb-5 pt-2">
          <View className="h-11 w-full justify-center"><Text numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header" className="text-center text-[34px] font-normal tracking-[-0.5px] text-white">{location?.name ?? (initialLoading ? 'Loading location…' : 'Location unavailable')}</Text></View>
          <View className="h-[108px] justify-center">{initialLoading ? <WeatherSkeleton width={145} height={88} /> : <TemperatureText value={data?.temperature} size="hero" />}</View>
          <View className="h-7 justify-center">{initialLoading ? <WeatherSkeleton width={125} height={22} /> : <Text className="text-[21px] font-medium text-white">{data?.condition ?? 'Weather unavailable'}</Text>}</View>
          <View className="mt-0.5 h-[26px] justify-center">{initialLoading ? <WeatherSkeleton width={112} height={20} /> : <TemperatureHighLow high={data?.high} low={data?.low} size="forecast" />}</View>
          <Pressable disabled={!failure && !stale && !saveError && status !== 'error'} onPress={saveError ? retrySave : retryAll} accessibilityRole="button" className="h-12 w-full justify-center">
            <Text accessibilityLiveRegion="polite" numberOfLines={2} className="text-center text-xs text-white/85">{saveError ? 'Favorites could not be saved · Tap to retry' : status === 'error' ? 'Favorites unavailable · Tap to retry' : failure ? data ? 'Saved forecast · Update failed · Tap to retry' : `${failure} Tap to retry.` : loading && data ? 'Updating weather…' : stale ? 'Saved forecast · Tap to refresh' : ''}</Text>
          </Pressable>
        </View>
        <HourlyForecast location={data} loading={initialLoading} />
        <WeeklyForecast location={data} loading={initialLoading} />
        <View className="flex-row gap-3">
          <InfoTile title="FEELS LIKE" icon="thermometer-outline" value={<TemperatureText value={data?.feelsLike} size="tile" />} description={feelsLikeDescription} loading={initialLoading} />
          <InfoTile title="HUMIDITY" icon="water-outline" value={data?.humidity == null ? '—' : `${Math.round(data.humidity)}%`} description="Relative humidity." loading={initialLoading} />
        </View>
        <Text className="py-2 text-center text-[11px] text-white/65"><Link href="https://open-meteo.com/">Weather: Open-Meteo</Link> · <Link href="https://www.geonames.org/">Locations: GeoNames</Link> · {ready ? temperatureSuffix(unit) : ''}{data ? `\n${data.timezone} · ${stale ? 'Saved' : 'Updated'} ${new Intl.DateTimeFormat('en-US', { timeZone: data.timezone, hour: 'numeric', minute: '2-digit' }).format(new Date((updatedAt ?? now)))}` : ''}</Text>
      </ScrollView>
    </View>
  </View>;
}
