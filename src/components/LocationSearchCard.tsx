import { router } from 'expo-router';
import { Keyboard, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { Location } from '@/types/weather';
import { locationRoute } from '@/services/locationRoute';
import { locationSubtitle } from '@/services/validation';
import { WeatherSkeleton } from './WeatherSkeleton';
export function LocationSearchCard({ location, pending }: { location: Location; pending: boolean }) {
  return <Pressable testID={`search-result-${location.id}`} disabled={pending} accessibilityRole="button" accessibilityLabel={`${location.name}, ${locationSubtitle(location)}. View forecast`} accessibilityState={{ disabled: pending }} onPress={() => { Keyboard.dismiss(); router.push(locationRoute(location)); }} className="mb-3 h-[112px] flex-row items-center gap-3 rounded-[20px] border border-white/10 bg-white/10 px-4" style={{ opacity: pending ? 0.65 : 1 }}>
    <View className="flex-1"><Text numberOfLines={1} className="text-[23px] font-semibold tracking-[-0.5px] text-white">{location.name}</Text><Text numberOfLines={2} className="mt-1 text-[13px] leading-5 text-white/85">{locationSubtitle(location)}</Text></View><Ionicons name="chevron-forward" size={22} color="#bfd3e3" />
  </Pressable>;
}
export function SearchCardSkeleton() {
  return <View accessibilityLabel="Searching locations" className="mb-3 h-[112px] justify-center gap-3 rounded-[20px] bg-white/10 px-4"><WeatherSkeleton width={150} height={25} /><WeatherSkeleton width={220} height={15} /></View>;
}
