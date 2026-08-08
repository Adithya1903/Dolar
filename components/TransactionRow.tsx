import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Transaction } from '@/lib/api/types';
import { Avatar } from './Avatar';
import { Colors } from '@/constants/Colors';
import { formatUsd, formatArs } from '@/lib/utils/formatCurrency';
import { formatRelative } from '@/lib/utils/formatTime';

interface Props {
  tx: Transaction;
  onPress?: () => void;
}

function iconSeed(tx: Transaction): { seed: string; label: string } {
  if (tx.type === 'yield') return { seed: 'yield', label: 'YL' };
  if (tx.type === 'card_spend')
    return { seed: tx.merchantName ?? 'card', label: tx.merchantName ?? 'CARD' };
  if (tx.counterparty)
    return { seed: tx.counterparty.avatarColor, label: tx.counterparty.name };
  return { seed: tx.id, label: '·' };
}

function title(tx: Transaction): string {
  if (tx.type === 'yield') return 'Yield earned';
  if (tx.type === 'card_spend') return tx.merchantName ?? 'Card purchase';
  if (tx.type === 'topup') return 'Top up';
  if (tx.counterparty) {
    const prefix = tx.type === 'receive' ? 'from' : 'to';
    return `${prefix === 'from' ? 'From' : 'To'} ${tx.counterparty.name}`;
  }
  return tx.type;
}

function subtitle(tx: Transaction): string | undefined {
  if (tx.type === 'card_spend' && tx.pesoAmount) {
    return `${formatArs(tx.pesoAmount)} · ${formatRelative(tx.createdAt)}`;
  }
  if (tx.description) return `${tx.description} · ${formatRelative(tx.createdAt)}`;
  return formatRelative(tx.createdAt);
}

export function TransactionRow({ tx, onPress }: Props) {
  const { seed, label } = iconSeed(tx);
  const isIncoming = tx.amountUsd > 0;
  const amountColor = isIncoming ? Colors.positive : Colors.text;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Avatar seed={seed} label={label} size={44} />
      <View style={{ flex: 1, marginLeft: 12, marginRight: 12 }}>
        <Text
          numberOfLines={1}
          style={{
            color: Colors.text,
            fontSize: 15.5,
            fontWeight: '600',
            fontFamily: 'Inter_600SemiBold',
          }}
        >
          {title(tx)}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            color: Colors.textMuted,
            fontSize: 13,
            marginTop: 2,
            fontFamily: 'Inter_400Regular',
          }}
        >
          {subtitle(tx)}
        </Text>
      </View>
      <Text
        style={{
          color: amountColor,
          fontSize: 15.5,
          fontWeight: '600',
          fontFamily: 'Inter_600SemiBold',
          fontVariant: ['tabular-nums'],
        }}
      >
        {isIncoming ? '+' : ''}
        {formatUsd(tx.amountUsd)}
      </Text>
    </Pressable>
  );
}
