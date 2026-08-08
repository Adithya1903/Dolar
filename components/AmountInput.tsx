import React from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/Colors';
import { splitDollars } from '@/lib/utils/formatCurrency';

interface Props {
  value: string; // raw integer-cents string e.g. "12345" -> "$123.45"
  onChange: (next: string) => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'];

export function AmountInput({ value, onChange }: Props) {
  const numValue = Number(value || '0');
  const { whole, frac } = splitDollars(numValue, 2);

  const handle = (k: string) => {
    Haptics.selectionAsync();
    if (k === '⌫') {
      onChange(value.length > 1 ? value.slice(0, -1) : '0');
      return;
    }
    if (k === '.') {
      // allow decimal — convert to fixed-point string handling
      if (value.includes('.')) return;
      onChange(value + '.');
      return;
    }
    if (value === '0') {
      onChange(k);
    } else {
      // limit to 2 decimals
      if (value.includes('.')) {
        const dec = value.split('.')[1] ?? '';
        if (dec.length >= 2) return;
      }
      onChange(value + k);
    }
  };

  return (
    <View>
      <View
        style={{
          alignItems: 'center',
          marginVertical: 24,
          flexDirection: 'row',
          justifyContent: 'center',
        }}
      >
        <Text style={{ ...amountStyle, fontSize: 44, paddingBottom: 14 }}>$</Text>
        <Text style={amountStyle}>{whole}</Text>
        <Text style={{ ...amountStyle, color: Colors.textMuted, fontSize: 44, paddingBottom: 14 }}>
          .{frac}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {KEYS.map((k) => (
          <Pressable
            key={k}
            onPress={() => handle(k)}
            style={({ pressed }) => ({
              width: '33.333%',
              height: 64,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.5 : 1,
            })}
          >
            <Text
              style={{
                fontSize: 28,
                fontWeight: '500',
                color: Colors.text,
                fontFamily:
                  Platform.OS === 'ios' ? undefined : 'Inter_500Medium',
              }}
            >
              {k}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const amountStyle = {
  fontSize: 64,
  fontWeight: '700' as const,
  color: Colors.text,
  fontVariant: ['tabular-nums'] as ['tabular-nums'],
  letterSpacing: -2,
  fontFamily: Platform.OS === 'ios' ? undefined : 'Inter_700Bold',
};
