import React, { useState } from 'react';
import { View, Text, ScrollView, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/Colors';
import { YieldChart } from '@/components/YieldChart';
import { useWalletStore } from '@/lib/store/useWalletStore';
import { toggleYield } from '@/lib/api/mockApi';
import { formatUsd } from '@/lib/utils/formatCurrency';
import { projectYield } from '@/lib/utils/yieldCalculator';

export default function EarnScreen() {
  const wallet = useWalletStore((s) => s.wallet);
  const setYieldEnabled = useWalletStore((s) => s.setYieldEnabled);
  const [principal, setPrincipal] = useState(wallet?.balanceUsdc ?? 4000);

  if (!wallet) return null;
  const apyPct = (wallet.apy * 100).toFixed(2);
  const projected = projectYield(principal, wallet.apy, 1);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <Text
          style={{
            fontSize: 28,
            fontWeight: '700',
            color: Colors.text,
            paddingHorizontal: 20,
            paddingTop: 8,
            fontFamily: 'Inter_700Bold',
            letterSpacing: -0.6,
          }}
        >
          Earn
        </Text>

        <View
          style={{
            marginHorizontal: 20,
            marginTop: 16,
            backgroundColor: Colors.surface,
            padding: 20,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: Colors.border,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: '700',
                  color: Colors.text,
                  fontFamily: 'Inter_700Bold',
                }}
              >
                Earn yield on your balance
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: Colors.textMuted,
                  marginTop: 4,
                  fontFamily: 'Inter_400Regular',
                }}
              >
                Currently earning{' '}
                <Text style={{ color: Colors.accent, fontWeight: '700' }}>
                  {apyPct}% APY
                </Text>
              </Text>
            </View>
            <Switch
              value={wallet.yieldEnabled}
              onValueChange={(v) => {
                Haptics.notificationAsync(
                  v
                    ? Haptics.NotificationFeedbackType.Success
                    : Haptics.NotificationFeedbackType.Warning,
                );
                setYieldEnabled(v);
                toggleYield(v);
              }}
              trackColor={{ true: Colors.accent, false: Colors.border }}
            />
          </View>

          <View style={{ marginTop: 20 }}>
            <YieldChart principal={principal} apy={wallet.apy} />
          </View>
        </View>

        <View
          style={{
            marginHorizontal: 20,
            marginTop: 16,
            backgroundColor: Colors.surface,
            padding: 20,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: Colors.border,
          }}
        >
          <Text
            style={{ color: Colors.textMuted, fontSize: 13, fontFamily: 'Inter_500Medium' }}
          >
            Projected earnings
          </Text>
          <Text
            style={{
              fontSize: 18,
              color: Colors.text,
              marginTop: 6,
              lineHeight: 26,
              fontFamily: 'Inter_500Medium',
              letterSpacing: -0.3,
            }}
          >
            If you keep{' '}
            <Text style={{ fontWeight: '700' }}>{formatUsd(principal)}</Text>{' '}
            here for 1 year, you'll earn{' '}
            <Text style={{ color: Colors.accent, fontWeight: '700' }}>
              {formatUsd(projected)}
            </Text>
            .
          </Text>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
            {[1000, 4000, 10000, 25000].map((p) => (
              <View
                key={p}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 999,
                  backgroundColor:
                    principal === p ? Colors.accent : Colors.accentSoft,
                }}
                onTouchEnd={() => {
                  Haptics.selectionAsync();
                  setPrincipal(p);
                }}
              >
                <Text
                  style={{
                    color: principal === p ? '#fff' : Colors.accent,
                    fontWeight: '600',
                    fontFamily: 'Inter_600SemiBold',
                    fontSize: 13,
                  }}
                >
                  {formatUsd(p, { decimals: 0 })}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View
          style={{
            marginHorizontal: 20,
            marginTop: 16,
            backgroundColor: Colors.accentSoft,
            padding: 20,
            borderRadius: 20,
          }}
        >
          <Text
            style={{
              fontSize: 14,
              color: Colors.accent,
              fontWeight: '700',
              fontFamily: 'Inter_700Bold',
              letterSpacing: 0.3,
            }}
          >
            HOW IT WORKS
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: Colors.text,
              marginTop: 8,
              lineHeight: 21,
              fontFamily: 'Inter_400Regular',
            }}
          >
            Your dollars are held in BlackRock's tokenized US Treasury fund (BUIDL).
            Yield comes from US T-bills — not crypto lending.
          </Text>
        </View>

        <View
          style={{
            flexDirection: 'row',
            paddingHorizontal: 20,
            marginTop: 16,
            gap: 8,
          }}
        >
          {[
            { t: 'Self-custodial', s: 'via Privy' },
            { t: 'Audited', s: 'by Trail of Bits' },
            { t: 'Insured', s: 'up to $250K' },
          ].map((b) => (
            <View
              key={b.t}
              style={{
                flex: 1,
                backgroundColor: Colors.surface,
                padding: 12,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: Colors.border,
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: Colors.text,
                  fontFamily: 'Inter_700Bold',
                }}
              >
                {b.t}
              </Text>
              <Text
                style={{
                  fontSize: 11,
                  color: Colors.textMuted,
                  marginTop: 2,
                  fontFamily: 'Inter_400Regular',
                }}
              >
                {b.s}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
