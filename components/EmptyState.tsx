import React from 'react';
import { View, Text } from 'react-native';
import { Colors } from '@/constants/Colors';

export function EmptyState({
  emoji = '💸',
  title,
  subtitle,
}: {
  emoji?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48 }}>
      <Text style={{ fontSize: 40, marginBottom: 12 }}>{emoji}</Text>
      <Text
        style={{
          fontSize: 16,
          fontWeight: '600',
          color: Colors.text,
          fontFamily: 'Inter_600SemiBold',
        }}
      >
        {title}
      </Text>
      {subtitle && (
        <Text
          style={{
            fontSize: 14,
            color: Colors.textMuted,
            marginTop: 6,
            textAlign: 'center',
            fontFamily: 'Inter_400Regular',
            paddingHorizontal: 24,
          }}
        >
          {subtitle}
        </Text>
      )}
    </View>
  );
}
