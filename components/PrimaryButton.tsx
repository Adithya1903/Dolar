import React from 'react';
import { Pressable, Text, ActivityIndicator, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/Colors';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
  haptic?: Haptics.ImpactFeedbackStyle | null;
  fullWidth?: boolean;
}

export function PrimaryButton({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  haptic = Haptics.ImpactFeedbackStyle.Medium,
  fullWidth = true,
}: Props) {
  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';

  const bg = isPrimary
    ? Colors.accent
    : isSecondary
    ? Colors.accentSoft
    : 'transparent';
  const fg = isPrimary ? '#fff' : Colors.accent;

  return (
    <Pressable
      onPress={() => {
        if (disabled || loading) return;
        if (haptic) Haptics.impactAsync(haptic);
        onPress?.();
      }}
      disabled={disabled || loading}
      style={({ pressed }) => ({
        backgroundColor: bg,
        opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        height: 56,
        borderRadius: 16,
        paddingHorizontal: 24,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        alignSelf: fullWidth ? 'stretch' : 'auto',
        transform: [{ scale: pressed ? 0.985 : 1 }],
      })}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text
          style={{
            color: fg,
            fontSize: 16,
            fontWeight: '600',
            fontFamily: 'Inter_600SemiBold',
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function ButtonRow({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: 12 }}>{children}</View>;
}
