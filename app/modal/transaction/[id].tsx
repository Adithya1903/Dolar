import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '@/constants/Colors';
import { Avatar } from '@/components/Avatar';
import { useTransactionsStore } from '@/lib/store/useTransactionsStore';
import { formatUsd, formatArs } from '@/lib/utils/formatCurrency';
import { formatRelative } from '@/lib/utils/formatTime';

export default function TxModal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const tx = useTransactionsStore((s) => s.transactions.find((t) => t.id === id));

  if (!tx) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
        <View style={{ padding: 20 }}>
          <Text style={{ color: Colors.text }}>Transaction not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const incoming = tx.amountUsd > 0;
  const seed = tx.counterparty?.avatarColor ?? tx.merchantName ?? tx.id;
  const label = tx.counterparty?.name ?? tx.merchantName ?? 'Yield';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'flex-end',
          paddingHorizontal: 20,
          paddingTop: 12,
        }}
      >
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: Colors.accent, fontWeight: '600', fontSize: 15 }}>
            Done
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View style={{ alignItems: 'center', marginTop: 8 }}>
          <Avatar seed={seed} label={label} size={64} />
          <Text
            style={{
              marginTop: 14,
              fontSize: 16,
              color: Colors.textMuted,
              fontFamily: 'Inter_500Medium',
            }}
          >
            {label}
          </Text>
          <Text
            style={{
              marginTop: 8,
              fontSize: 44,
              color: incoming ? Colors.positive : Colors.text,
              fontWeight: '700',
              fontFamily: 'Inter_700Bold',
              fontVariant: ['tabular-nums'],
              letterSpacing: -1.2,
            }}
          >
            {incoming ? '+' : ''}
            {formatUsd(tx.amountUsd)}
          </Text>
          {tx.pesoAmount && (
            <Text style={{ color: Colors.textMuted, marginTop: 4, fontSize: 14 }}>
              {formatArs(tx.pesoAmount)}
            </Text>
          )}
        </View>

        <View
          style={{
            marginTop: 24,
            backgroundColor: Colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: Colors.border,
          }}
        >
          <Detail label="Status" value={tx.status} />
          <Detail label="Type" value={tx.type.replace('_', ' ')} />
          <Detail label="When" value={formatRelative(tx.createdAt)} />
          {tx.description && <Detail label="Note" value={tx.description} />}
          {tx.fxRate && (
            <Detail
              label="FX rate"
              value={`1 USD ≈ ${tx.fxRate.toLocaleString('en-US')} ARS`}
              last
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Detail({
  label,
  value,
  last,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: Colors.border,
      }}
    >
      <Text style={{ color: Colors.textMuted, fontSize: 14 }}>{label}</Text>
      <Text
        style={{
          color: Colors.text,
          fontSize: 14,
          fontWeight: '600',
          fontFamily: 'Inter_600SemiBold',
          textTransform: 'capitalize',
        }}
      >
        {value}
      </Text>
    </View>
  );
}
