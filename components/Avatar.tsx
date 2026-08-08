import React from 'react';
import { View, Text, Platform } from 'react-native';
import { avatarGradientFor } from '@/constants/Colors';

interface Props {
  seed: string;
  label?: string;
  size?: number;
}

export function Avatar({ seed, label, size = 40 }: Props) {
  const [c1, c2] = avatarGradientFor(seed);
  const initials = (label ?? seed)
    .replace(/[^a-zA-Z ]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? '')
    .join('') || '·';

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c1,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: c2,
          opacity: 0.55,
          transform: [{ translateX: size * 0.2 }, { translateY: size * 0.2 }],
          width: size,
          height: size,
          borderRadius: size / 2,
        }}
      />
      <Text
        style={{
          color: 'white',
          fontWeight: '600',
          fontSize: size * 0.38,
          fontFamily: Platform.OS === 'ios' ? undefined : 'Inter_600SemiBold',
        }}
      >
        {initials}
      </Text>
    </View>
  );
}
