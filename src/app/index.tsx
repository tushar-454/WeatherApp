import { useEffect, useMemo, useState } from 'react';
import { Pressable, FlatList, Keyboard, KeyboardAvoidingView, Platform, RefreshControl, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FavoriteCardSkeleton, WeatherLocationCard } from '@/components/WeatherLocationCard';
import { LocationSearchCard, SearchCardSkeleton } from '@/components/LocationSearchCard';
import { TemperatureUnitMenu } from '@/components/TemperatureUnitMenu';
import { WeatherSearchInput } from '@/components/WeatherSearchInput';
import { useFavorites } from '@/state/FavoritesProvider';
import { useLocationSearch } from '@/hooks/useLocationSearch';
import { weatherCache } from '@/hooks/useWeather';
import type { Location } from '@/types/weather';
type Row = { id: string; location?: Location };
const skeletonRows: Row[] = Array.from({ length: 3 }, (_, i) => ({ id: `skeleton-${i}` }));
export default function LocationsScreen() {
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const { locations: favorites, status, saveError, reload, retrySave, unresolvedLegacyIds } = useFavorites();
  const search = useLocationSearch(query);
  const searching = query.trim().length > 0;
  const pending = search.pending;
  const rows: Row[] = useMemo(() => {
    if (!searching && status === 'loading') return skeletonRows;
    const locations = searching ? search.results : favorites;
    if (searching && pending && !locations.length) return skeletonRows;
    return locations.map(location => ({ id: location.id, location }));
  }, [favorites, searching, search.results, status, pending]);
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  async function refresh() {
    setRefreshing(true);
    try { await weatherCache.refresh(favorites); } finally { setRefreshing(false); }
  }
  const searchError = searching && search.status === 'error' && !pending;
  return <View className="flex-1 bg-[#224966]">
    <LinearGradient colors={['#1c3d5b', '#285a78', '#163c58']} style={{ position: 'absolute', inset: 0 }} />
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <View className="mx-auto w-full max-w-[600px] flex-1" style={{ paddingTop: insets.top }}>
        <View className="px-5 pb-3 pt-2"><Text accessibilityRole="header" className="text-[34px] font-bold tracking-[-0.8px] text-white">Weather</Text><Pressable accessibilityRole="button" accessibilityLabel="Temperature units" accessibilityState={{ expanded: menuOpen }} onPress={() => setMenuOpen(open => !open)} style={{ position: 'absolute', right: 16, top: 8, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="ellipsis-horizontal" size={27} color="white" /></Pressable></View>
        <FlatList data={rows} keyExtractor={item => item.id}
          renderItem={({ item }) => !item.location ? searching ? <SearchCardSkeleton /> : <FavoriteCardSkeleton /> : searching ? <LocationSearchCard location={item.location} pending={pending} /> : <WeatherLocationCard location={item.location} />}
          contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 8, flexGrow: 1 }}
          refreshControl={!searching ? <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor="white" colors={['#ffffff']} /> : undefined}
          showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          ListEmptyComponent={<View className="flex-1 items-center justify-center px-8 pb-16">
            <Ionicons name={searching ? 'search-outline' : 'heart-outline'} size={42} color="#adc7dc" />
            <Text accessibilityRole="header" className="mt-4 text-center text-[23px] font-semibold text-white">{searching ? query.trim().length < 2 ? 'Search worldwide' : searchError ? 'Search unavailable' : 'No locations found' : status === 'error' ? 'Favorites unavailable' : "You don't have any favorite locations yet."}</Text>
            <Text className="mt-2 text-center text-[15px] leading-6 text-[#bfd3e3]">{searching ? query.trim().length < 2 ? 'Enter at least two characters. Three or more finds similar names.' : searchError ? search.error : 'Try another city or postal code. You can add a country after a comma.' : status === 'error' ? 'Saved data has been preserved. Please retry loading.' : 'Search for a city and add it to your favorites.'}</Text>
            {!searching && status === 'error' && <Pressable onPress={() => void reload()} accessibilityRole="button" className="min-h-12 justify-center"><Text className="text-base text-white">Retry loading favorites</Text></Pressable>}
          </View>}
        />
        {/* A reserved feedback slot keeps the bottom input stationary across all request states. */}
        <View className="h-11 justify-center px-5">
          {searching ? searchError ? <Pressable onPress={search.retry} accessibilityRole="button" className="min-h-11 justify-center"><Text numberOfLines={2} className="text-center text-xs text-white">Search unavailable · Tap to retry</Text></Pressable> : <Text accessibilityLiveRegion="polite" className="text-center text-xs text-white/75">{pending ? 'Searching…' : query.trim().length < 2 ? 'Enter at least two characters' : 'Locations by Open-Meteo / GeoNames'}</Text> : saveError ? <Pressable onPress={retrySave} accessibilityRole="button" className="min-h-11 justify-center"><Text className="text-center text-xs text-white">Favorites could not be saved · Tap to retry</Text></Pressable> : unresolvedLegacyIds.length > 0 ? <Text numberOfLines={2} className="text-center text-xs text-white/85">{unresolvedLegacyIds.length} older favorite(s) could not be resolved. Saved IDs are preserved; search to add them again.</Text> : null}
        </View>
        <View className="px-[18px] pt-2" style={{ paddingBottom: keyboardVisible ? 12 : Math.max(insets.bottom, 12) }}><WeatherSearchInput value={query} onChangeText={setQuery} /></View>
      </View>
    </KeyboardAvoidingView>
    {menuOpen && <TemperatureUnitMenu top={insets.top + 56} onDismiss={() => setMenuOpen(false)} />}
  </View>;
}
