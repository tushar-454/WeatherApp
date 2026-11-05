import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, TextInput, View } from 'react-native';

export function WeatherSearchInput({ value, onChangeText }: { value: string; onChangeText: (text: string) => void }) {
  return (
    <View className="min-h-[50px] flex-row items-center rounded-full border border-white/15 bg-[#142f49]/85 pl-4 pr-1">
      <Ionicons name="search" size={21} color="#afc5d7" />
      <TextInput
        accessibilityLabel="Search for a city or postal code"
        placeholder="Search for a city or postal code"
        placeholderTextColor="#afc5d7"
        value={value} onChangeText={onChangeText}
        autoCorrect={false} autoCapitalize="none" returnKeyType="search"
        selectionColor="#c0e5ff" className="min-h-[48px] flex-1 px-2 text-[16px] text-white"
      />
      {value.length > 0 && <Pressable onPress={() => onChangeText('')} accessibilityRole="button" accessibilityLabel="Clear search" className="h-11 w-11 items-center justify-center"><Ionicons name="close-circle" size={21} color="#afc5d7" /></Pressable>}
    </View>
  );
}
