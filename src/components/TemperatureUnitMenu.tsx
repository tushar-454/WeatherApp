import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTemperatureUnit } from '@/state/TemperatureUnitProvider';

export function TemperatureUnitMenu({ top, onDismiss }: { top: number; onDismiss: () => void }) {
  const { unit, ready, saveError, setUnit } = useTemperatureUnit();
  return <View style={StyleSheet.absoluteFill} onAccessibilityEscape={onDismiss}>
    <Pressable accessibilityRole="button" accessibilityLabel="Dismiss temperature menu" onPress={onDismiss} style={StyleSheet.absoluteFill} />
    <View pointerEvents="box-none" style={{ position: 'absolute', top, left: 0, right: 0, alignItems: 'center' }}>
      <View pointerEvents="box-none" style={{ width: '100%', maxWidth: 600, alignItems: 'flex-end', paddingHorizontal: 20 }}>
        <View accessibilityViewIsModal style={{ width: 228, borderRadius: 14, backgroundColor: '#edf3f8', overflow: 'hidden', boxShadow: '0 6px 24px #00000040' }}>
          <Text style={{ paddingHorizontal: 16, paddingVertical: 12, fontSize: 12, color: '#536778' }}>Temperature unit{saveError ? ' · Tap to retry saving' : ''}</Text>
          {(['celsius', 'fahrenheit'] as const).map(option => <Pressable key={option} disabled={!ready} accessibilityRole="menuitem" accessibilityLabel={option === 'celsius' ? 'Celsius (°C)' : 'Fahrenheit (°F)'} accessibilityState={{ selected: ready && unit === option, disabled: !ready }}
            onPress={() => { setUnit(option); onDismiss(); }} style={({ pressed }) => ({ minHeight: 48, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#cbd5df', backgroundColor: pressed ? '#d8e5ef' : 'transparent' })}>
            <Text style={{ color: '#17354b', fontSize: 16 }}>{option === 'celsius' ? 'Celsius (°C)' : 'Fahrenheit (°F)'}</Text>
            <Ionicons name="checkmark" size={20} color="#2376b3" style={{ opacity: ready && unit === option ? 1 : 0 }} />
          </Pressable>)}
        </View>
      </View>
    </View>
  </View>;
}
