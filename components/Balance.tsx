import React, { useEffect, useState } from 'react';
import { View, Text, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedReaction,
  withTiming,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { Colors } from '@/constants/Colors';
import { splitDollars } from '@/lib/utils/formatCurrency';

interface Props {
  /** Current balance value (can be a high-precision live value). */
  amount: number;
  /** Daily yield to display in the pill below ("+$0.44 today"). */
  todayYield?: number;
  label?: string;
  /** When true, animate from 0 to amount on mount. */
  animateMount?: boolean;
}

const numFamily =
  Platform.OS === 'ios' ? undefined : 'Inter_700Bold';

export function Balance({
  amount,
  todayYield,
  label = 'Your balance',
  animateMount = true,
}: Props) {
  const target = useSharedValue(animateMount ? 0 : amount);
  const [display, setDisplay] = useState(animateMount ? 0 : amount);

  useEffect(() => {
    target.value = withTiming(amount, {
      duration: animateMount ? 900 : 250,
      easing: Easing.out(Easing.cubic),
    });
  }, [amount, animateMount, target]);

  useAnimatedReaction(
    () => target.value,
    (v) => {
      runOnJS(setDisplay)(v);
    },
  );

  // Show 4 decimals when actively ticking (fractional movement), else 2.
  const isTicking = Math.abs(display - Math.round(display * 100) / 100) > 1e-6;
  const decimals = isTicking ? 4 : 2;
  const { whole, frac } = splitDollars(display, decimals);

  return (
    <View>
      <Text
        style={{
          color: Colors.textMuted,
          fontSize: 14,
          fontFamily: 'Inter_500Medium',
          letterSpacing: 0.2,
        }}
      >
        {label}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          marginTop: 6,
        }}
      >
        <Text
          style={{
            color: Colors.text,
            fontSize: 56,
            lineHeight: 60,
            fontWeight: '700',
            fontFamily: numFamily,
            fontVariant: ['tabular-nums'],
            letterSpacing: -1.5,
          }}
        >
          ${whole}
        </Text>
        <Text
          style={{
            color: Colors.text,
            fontSize: isTicking ? 24 : 32,
            lineHeight: 36,
            fontWeight: '600',
            fontFamily: numFamily,
            fontVariant: ['tabular-nums'],
            marginLeft: 2,
            paddingBottom: isTicking ? 8 : 6,
            letterSpacing: -0.5,
          }}
        >
          .{frac}
        </Text>
      </View>

      {todayYield != null && todayYield > 0 && (
        <Animated.View
          style={{
            marginTop: 10,
            backgroundColor: Colors.accentSoft,
            alignSelf: 'flex-start',
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 999,
          }}
        >
          <Text
            style={{
              color: Colors.accent,
              fontSize: 13,
              fontWeight: '600',
              fontFamily: 'Inter_600SemiBold',
            }}
          >
            +${todayYield.toFixed(2)} today
          </Text>
        </Animated.View>
      )}
    </View>
  );
}
