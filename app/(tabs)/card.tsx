import React, { useMemo } from 'react';
import { View, Text, ScrollView, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/Colors';
import { VirtualCard } from '@/components/Card';
import { PrimaryButton } from '@/components/PrimaryButton';
import { TransactionRow } from '@/components/TransactionRow';
import { EmptyState } from '@/components/EmptyState';
import { useUserStore } from '@/lib/store/useUserStore';
import { useWalletStore } from '@/lib/store/useWalletStore';
import { useTransactionsStore } from '@/lib/store/useTransactionsStore';
import { formatUsd } from '@/lib/utils/formatCurrency';

export default function CardScreen() {
  const user = useUserStore((s) => s.user);
  const card = useWalletStore((s) => s.card);
  const freezeCard = useWalletStore((s) => s.freezeCard);
  const transactions = useTransactionsStore((s) => s.transactions);

  const cardTxs = useMemo(
    () => transactions.filter((t) => t.type === 'card_spend'),
    [transactions],
  );

  const monthSpend = useMemo(() => {
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    return cardTxs
      .filter((t) => t.createdAt >= start.getTime())
      .reduce((s, t) => s + -t.amountUsd, 0);
  }, [cardTxs]);

  if (!card || !user) return null;
  const frozen = card.status === 'frozen';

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
          Card
        </Text>

        <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
          <VirtualCard card={card} holderName={user.displayName} />
        </View>

        <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
          <PrimaryButton
            label="Add to Apple Wallet"
            variant="secondary"
            onPress={() =>
              Alert.alert('Coming soon', 'Apple Wallet integration ships in v2.')
            }
          />
        </View>

        <View
          style={{
            marginHorizontal: 20,
            marginTop: 24,
            backgroundColor: Colors.surface,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: Colors.border,
          }}
        >
          <Text
            style={{ color: Colors.textMuted, fontSize: 13, fontFamily: 'Inter_500Medium' }}
          >
            Spending this month
          </Text>
          <Text
            style={{
              fontSize: 28,
              fontWeight: '700',
              color: Colors.text,
              marginTop: 4,
              fontVariant: ['tabular-nums'],
              fontFamily: 'Inter_700Bold',
              letterSpacing: -0.6,
            }}
          >
            {formatUsd(monthSpend)}
          </Text>
        </View>

        <Text style={sectionLabel}>RECENT</Text>
        <View
          style={{
            marginHorizontal: 20,
            backgroundColor: Colors.surface,
            borderRadius: 16,
            paddingHorizontal: 16,
            borderWidth: 1,
            borderColor: Colors.border,
          }}
        >
          {cardTxs.length === 0 ? (
            <EmptyState
              emoji="💳"
              title="No card activity yet"
              subtitle="Your card purchases in pesos will show up here."
            />
          ) : (
            cardTxs.map((tx, i) => (
              <View key={tx.id}>
                <TransactionRow tx={tx} />
                {i < cardTxs.length - 1 && (
                  <View
                    style={{
                      height: 1,
                      backgroundColor: Colors.border,
                      marginLeft: 56,
                    }}
                  />
                )}
              </View>
            ))
          )}
        </View>

        <Text style={sectionLabel}>SETTINGS</Text>
        <View
          style={{
            marginHorizontal: 20,
            backgroundColor: Colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: Colors.border,
          }}
        >
          <View style={settingRow}>
            <Text style={settingLabel}>Freeze card</Text>
            <Switch
              value={frozen}
              onValueChange={(v) => {
                Haptics.notificationAsync(
                  v
                    ? Haptics.NotificationFeedbackType.Warning
                    : Haptics.NotificationFeedbackType.Success,
                );
                freezeCard(v);
              }}
              trackColor={{ true: Colors.accent, false: Colors.border }}
            />
          </View>
          <View style={[settingRow, { borderTopWidth: 1, borderTopColor: Colors.border }]}>
            <Text style={settingLabel}>Replace card</Text>
            <Text style={{ color: Colors.textMuted }}>›</Text>
          </View>
          <View style={[settingRow, { borderTopWidth: 1, borderTopColor: Colors.border }]}>
            <Text style={settingLabel}>View card details</Text>
            <Text style={{ color: Colors.textMuted }}>›</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const sectionLabel = {
  fontSize: 13,
  fontWeight: '600' as const,
  color: Colors.textMuted,
  paddingHorizontal: 20,
  marginTop: 24,
  marginBottom: 10,
  fontFamily: 'Inter_600SemiBold',
  letterSpacing: 0.4,
};

const settingRow = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  justifyContent: 'space-between' as const,
  paddingHorizontal: 16,
  paddingVertical: 14,
};

const settingLabel = {
  fontSize: 15,
  color: Colors.text,
  fontWeight: '500' as const,
  fontFamily: 'Inter_500Medium',
};
