import { View } from 'react-native';
export function WeatherSkeleton({ width = 64, height = 16 }: { width?: number; height?: number }) {
  // Static skeletons respect reduced motion without an animation listener.
  return <View accessible={false} style={{ width, height, borderRadius: 6, backgroundColor: 'rgba(224,239,255,0.22)' }} />;
}
