import { Text, View, type TextStyle } from 'react-native';
import { useTemperatureUnit } from '@/state/TemperatureUnitProvider';
import { formatTemperature, temperatureNumber, temperatureSuffix } from '@/utils/temperature';

const sizes = {
  hero: { font: 96, height: 108, weight: '200', spacing: -5 },
  card: { font: 49, height: 53, weight: '300', spacing: -2 },
  forecast: { font: 19, height: 24, weight: '500', spacing: 0 },
  tile: { font: 32, height: 40, weight: '400', spacing: 0 },
  compact: { font: 13, height: 16, weight: '500', spacing: 0 },
} as const;

export function TemperatureText({ value, size = 'forecast', color = 'white' }: {
  value: number | null | undefined; size?: keyof typeof sizes; color?: string;
}) {
  const { unit, ready } = useTemperatureUnit();
  const spec = sizes[size];
  const number = ready ? temperatureNumber(value, unit) : '—';
  const textStyle: TextStyle = { color, fontWeight: spec.weight, includeFontPadding: false, fontVariant: ['tabular-nums'] };
  // Separate native Text siblings top-align the suffix without changing the numeric baseline.
  // A fixed slot reserves room for signed three-digit values in either unit.
  return <View accessible accessibilityLabel={ready ? formatTemperature(value, unit) : 'Loading temperature'} style={{ height: spec.height, width: spec.font * 2.35, flexDirection: 'row', justifyContent: size === 'hero' ? 'center' : size === 'tile' ? 'flex-start' : 'flex-end', alignItems: 'flex-start', flexShrink: 0 }}>
    <Text numberOfLines={1} adjustsFontSizeToFit style={[textStyle, { fontSize: spec.font, lineHeight: spec.height, letterSpacing: spec.spacing, flexShrink: 1 }]}>{number}</Text>
    <Text style={[textStyle, { fontSize: Math.round(spec.font * 0.36), lineHeight: Math.round(spec.font * 0.48), marginTop: spec.height * 0.12, letterSpacing: 0, opacity: ready && number !== '—' ? 1 : 0 }]}>{temperatureSuffix(unit)}</Text>
  </View>;
}

export function TemperatureHighLow({ high, low, size = 'compact' }: { high?: number | null; low?: number | null; size?: 'compact' | 'forecast' }) {
  const spec = sizes[size];
  return <View style={{ flexDirection: 'row', alignItems: 'center', height: spec.height }}>
    <Text style={{ color: 'white', fontSize: spec.font, fontWeight: '500' }}>H:</Text><TemperatureText value={high} size={size} />
    <Text style={{ color: 'white', fontSize: spec.font, fontWeight: '500', marginLeft: 6 }}>L:</Text><TemperatureText value={low} size={size} />
  </View>;
}
