import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getWeatherLocationById } from '@/data/weather';
import { formatTemperature as temp } from '@/utils/weather';
import { WeatherBackground } from '@/components/WeatherBackground';
import { ForecastPanel, HourlyForecast, WeeklyForecast } from '@/components/WeatherForecast';

import { useFavorites } from '@/state/FavoritesProvider';

function goBack() { if (router.canGoBack()) router.back(); else router.replace('/'); }

export default function WeatherDetailsScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const location = getWeatherLocationById(typeof id === 'string' ? id : '');
  const insets = useSafeAreaInsets();
  const { isFavorite, toggleFavorite, status } = useFavorites();
  const favorited = location ? isFavorite(location.id) : false;
  return (
    <View className="flex-1 bg-[#438dc5]">
      <WeatherBackground type={location?.backgroundType} />
      <View className="mx-auto w-full max-w-[600px] flex-1" style={{ paddingTop: insets.top }}>
        <View className="h-11 flex-row items-center justify-between px-3">
          <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Back to weather locations" className="h-11 w-11 items-center justify-center rounded-full bg-[#15517f]/25">
            <Ionicons name="chevron-back" size={27} color="white" />
          </Pressable>
          {location && status === 'ready' && (
            <Pressable onPress={() => toggleFavorite(location.id)} accessibilityRole="button" accessibilityLabel={`${favorited ? 'Remove' : 'Add'} ${location.city} ${favorited ? 'from' : 'to'} favorites`} accessibilityState={{ selected: favorited }} className="h-11 w-11 items-center justify-center rounded-full bg-[#15517f]/25">
              <Ionicons name={favorited ? 'heart' : 'heart-outline'} size={27} color={favorited ? '#ff8fa8' : 'white'} />
            </Pressable>
          )}
        </View>
        {location ? (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 15, paddingBottom: Math.max(insets.bottom, 20) }}>
            <View className="items-center pb-11 pt-2">
              <Text accessibilityRole="header" className="text-center text-[34px] font-normal tracking-[-0.5px] text-white">{location.city}</Text>
              <Text accessibilityLabel={`${location.temperature} degrees Fahrenheit`} className="text-[96px] font-extralight leading-[108px] tracking-[-5px] text-white">{temp(location.temperature)}</Text>
              <Text className="text-[21px] font-medium text-white">{location.condition}</Text>
              <Text className="mt-0.5 text-[19px] font-medium text-white">H:{temp(location.high)}  L:{temp(location.low)}</Text>
            </View>
            <HourlyForecast location={location} />
            <WeeklyForecast location={location} />
            <View className="flex-row gap-3">
              <View className="flex-1"><ForecastPanel><View className="min-h-[126px] p-4"><View className="flex-row items-center gap-1"><Ionicons name="thermometer-outline" size={14} color="#c0d8ee" /><Text className="text-[11px] font-medium text-[#c0d8ee]">FEELS LIKE</Text></View><Text className="mt-2 text-[32px] text-white">{temp(location.feelsLike)}</Text><Text className="mt-1 text-[13px] text-white/90">Similar to the actual temperature.</Text></View></ForecastPanel></View>
              <View className="flex-1"><ForecastPanel><View className="min-h-[126px] p-4"><View className="flex-row items-center gap-1"><Ionicons name="water-outline" size={14} color="#c0d8ee" /><Text className="text-[11px] font-medium text-[#c0d8ee]">HUMIDITY</Text></View><Text className="mt-2 text-[32px] text-white">{location.humidity}%</Text><Text className="mt-1 text-[13px] text-white/90">Relative humidity.</Text></View></ForecastPanel></View>
            </View>
            <Text className="py-2 text-center text-[11px] text-white/65">Mock forecast · All temperatures in °F</Text>
          </ScrollView>
        ) : (
          <View className="flex-1 items-center justify-center px-8">
            <Ionicons name="cloud-offline-outline" size={48} color="white" />
            <Text className="mt-4 text-center text-2xl font-semibold text-white">Location unavailable</Text>
            <Text className="mt-2 text-center text-base text-white/85">This location is not in our sample forecast.</Text>
            <Pressable accessibilityRole="button" onPress={goBack} className="mt-6 min-h-12 justify-center rounded-full bg-[#194e78] px-6"><Text className="text-base font-semibold text-white">Back to Weather</Text></Pressable>
          </View>
        )}
      </View>
    </View>
  );
}
