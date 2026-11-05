import { useEffect, useMemo, useState } from 'react';
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { searchLocations } from '@/data/weather';
import { WeatherLocationCard } from '@/components/WeatherLocationCard';
import { WeatherSearchInput } from '@/components/WeatherSearchInput';

export default function LocationsScreen() {
  const [query, setQuery] = useState('');
  const locations = useMemo(() => searchLocations(query), [query]);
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
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center px-8 pb-16">
                <Ionicons name="search-outline" size={42} color="#adc7dc" />
                <Text accessibilityRole="header" className="mt-4 text-center text-[23px] font-semibold text-white">No locations found</Text>
                <Text className="mt-2 text-center text-[15px] leading-6 text-[#bfd3e3]">Try another city, country, or airport.</Text>
              </View>
            }
          />
          {/* The keyboard already covers the bottom safe area when visible. */}
          <View className="px-[18px] pt-2" style={{ paddingBottom: keyboardVisible ? 12 : Math.max(insets.bottom, 12) }}>
            <WeatherSearchInput value={query} onChangeText={setQuery} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
