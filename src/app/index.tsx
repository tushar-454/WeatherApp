import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, FlatList, Keyboard, KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getWeatherLocationById, searchLocations, type WeatherLocation } from '@/data/weather';
import { WeatherLocationCard } from '@/components/WeatherLocationCard';
import { WeatherSearchInput } from '@/components/WeatherSearchInput';

import { useFavorites } from '@/state/FavoritesProvider';

export default function LocationsScreen() {
  const [query, setQuery] = useState('');
  const { favoriteIds, status, saveError, reload } = useFavorites();
  const searching = query.trim().length > 0;
  const locations = useMemo(() => searching ? searchLocations(query) : favoriteIds.map(getWeatherLocationById).filter((location): location is WeatherLocation => !!location), [query, searching, favoriteIds]);
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());

  useEffect(() => {
    // iOS supplies the animation before it starts; Android supplies did events.
    // KeyboardAvoidingView owns the displacement and keyboard animation.
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardVisible(true),
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <View className="flex-1 bg-[#224966]">
      <LinearGradient colors={['#1c3d5b', '#285a78', '#163c58']} style={{ position: 'absolute', inset: 0 }} />
      {/* Padding handles edge-to-edge Android without locking the initial height. */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <View className="mx-auto w-full max-w-[600px] flex-1" style={{ paddingTop: insets.top }}>
          <View className="px-5 pb-3 pt-2">
            <Text accessibilityRole="header" className="text-[34px] font-bold tracking-[-0.8px] text-white">Weather</Text>
          </View>
          <FlatList
            data={locations} keyExtractor={item => item.id}
            renderItem={({ item }) => <WeatherLocationCard location={item} />}
            contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 8, flexGrow: 1 }}
            showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
            ListEmptyComponent={!searching && status !== 'ready' ? (
              <View className="flex-1 items-center justify-center px-8">
                {status === 'loading' ? <ActivityIndicator color="white" accessibilityLabel="Loading favorites" /> : (
                  <Pressable onPress={() => void reload()} accessibilityRole="button" className="min-h-12 justify-center">
                    <Text className="text-center text-base text-white">Unable to load favorites. Tap to retry.</Text>
                  </Pressable>
                )}
              </View>
            ) : (
              <View className="flex-1 items-center justify-center px-8 pb-16">
                <Ionicons name={searching ? "search-outline" : "heart-outline"} size={42} color="#adc7dc" />
                <Text accessibilityRole="header" className="mt-4 text-center text-[23px] font-semibold text-white">{searching ? "No locations found" : "You don't have any favorite locations yet."}</Text>
                <Text className="mt-2 text-center text-[15px] leading-6 text-[#bfd3e3]">{searching ? "Try another city, country, or airport." : "Search for a city and add it to your favorites."}</Text>
              </View>
            )}
          />
          {saveError && <Text accessibilityRole="alert" className="px-5 text-center text-sm text-white">Favorites could not be saved. Your next change will retry.</Text>}
          {/* The keyboard already covers the bottom safe area when visible. */}
          <View className="px-[18px] pt-2" style={{ paddingBottom: keyboardVisible ? 12 : Math.max(insets.bottom, 12) }}>
            <WeatherSearchInput value={query} onChangeText={setQuery} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
