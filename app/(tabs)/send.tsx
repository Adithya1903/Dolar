import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/Colors';
import { Avatar } from '@/components/Avatar';
import { PrimaryButton } from '@/components/PrimaryButton';
import { AmountInput } from '@/components/AmountInput';
import { MOCK_CONTACTS, sendMoney } from '@/lib/api/mockApi';
import { useWalletStore } from '@/lib/store/useWalletStore';
import { useTransactionsStore } from '@/lib/store/useTransactionsStore';
import { formatUsd } from '@/lib/utils/formatCurrency';

type Step = 'recipient' | 'amount' | 'sent';

export default function SendScreen() {
  const router = useRouter();
  const wallet = useWalletStore((s) => s.wallet);
  const [step, setStep] = useState<Step>('recipient');
  const [tab, setTab] = useState<'dolar' | 'external'>('dolar');
  const [recipient, setRecipient] = useState<{
    name: string;
    seed: string;
    isExternal: boolean;
  } | null>(null);
  const [externalAddr, setExternalAddr] = useState('');
  const [amount, setAmount] = useState('0');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  const num = Number(amount) || 0;
  const remaining = (wallet?.balanceUsdc ?? 0) - num;

  const reset = () => {
    setStep('recipient');
    setRecipient(null);
    setAmount('0');
    setNote('');
  };

  const submit = async () => {
    if (!recipient || num <= 0) return;
    setSending(true);
    try {
      const tx = await sendMoney({
        toName: recipient.name,
        toAvatarSeed: recipient.seed,
        isExternal: recipient.isExternal,
        amount: num,
        note: note.trim() || undefined,
      });
      useTransactionsStore.getState().prepend(tx);
      useWalletStore.getState().adjustBalance(tx.amountUsd);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStep('sent');
      setTimeout(() => {
        reset();
        router.replace('/(tabs)');
      }, 1800);
    } finally {
      setSending(false);
    }
  };

  if (step === 'sent') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              width: 96,
              height: 96,
              borderRadius: 48,
              backgroundColor: Colors.accentSoft,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
            }}
          >
            <Text style={{ fontSize: 48, color: Colors.accent }}>✓</Text>
          </View>
          <Text
            style={{
              fontSize: 24,
              fontWeight: '700',
              color: Colors.text,
              fontFamily: 'Inter_700Bold',
              letterSpacing: -0.5,
            }}
          >
            Sent
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: Colors.textMuted,
              marginTop: 6,
              fontFamily: 'Inter_400Regular',
            }}
          >
            {formatUsd(num)} to {recipient?.name}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (step === 'amount') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 20,
            paddingTop: 8,
            gap: 12,
          }}
        >
          <Pressable onPress={() => setStep('recipient')}>
            <Text style={{ fontSize: 24, color: Colors.text }}>‹</Text>
          </Pressable>
          <Avatar
            seed={recipient?.seed ?? 'x'}
            label={recipient?.name ?? 'X'}
            size={36}
          />
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '600',
                color: Colors.text,
                fontFamily: 'Inter_600SemiBold',
              }}
            >
              {recipient?.name}
            </Text>
            <Text style={{ color: Colors.textMuted, fontSize: 13 }}>
              {recipient?.isExternal ? 'External wallet' : 'Dolar user'}
            </Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          <AmountInput value={amount} onChange={setAmount} />

          <View style={{ paddingHorizontal: 20 }}>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="What's it for?"
              placeholderTextColor={Colors.textMuted}
              style={{
                backgroundColor: Colors.surface,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 14,
                fontSize: 15,
                color: Colors.text,
                borderWidth: 1,
                borderColor: Colors.border,
                fontFamily: 'Inter_400Regular',
              }}
            />
            <Text
              style={{
                color: Colors.textMuted,
                fontSize: 13,
                marginTop: 12,
                textAlign: 'center',
                fontFamily: 'Inter_400Regular',
              }}
            >
              You'll have {formatUsd(Math.max(0, remaining))} remaining
            </Text>

            <View style={{ marginTop: 20 }}>
              <PrimaryButton
                label={`Send ${formatUsd(num)}`}
                onPress={submit}
                loading={sending}
                disabled={num <= 0 || num > (wallet?.balanceUsdc ?? 0)}
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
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
          Send
        </Text>

        <View style={{ flexDirection: 'row', paddingHorizontal: 20, marginTop: 16, gap: 8 }}>
          <Pressable
            onPress={() => setTab('dolar')}
            style={[tabStyle, tab === 'dolar' && tabActiveStyle]}
          >
            <Text style={[tabText, tab === 'dolar' && tabTextActive]}>
              Dolar users
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('external')}
            style={[tabStyle, tab === 'external' && tabActiveStyle]}
          >
            <Text style={[tabText, tab === 'external' && tabTextActive]}>
              External wallet
            </Text>
          </Pressable>
        </View>

        {tab === 'dolar' ? (
          <View style={{ marginTop: 20, paddingHorizontal: 20 }}>
            <Text style={sectionLabel}>RECENT</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -8 }}
              contentContainerStyle={{ paddingHorizontal: 8, gap: 16 }}
            >
              {MOCK_CONTACTS.slice(0, 3).map((c) => (
                <Pressable
                  key={c.username}
                  onPress={() => {
                    setRecipient({
                      name: c.displayName,
                      seed: c.avatarColor,
                      isExternal: false,
                    });
                    setStep('amount');
                  }}
                  style={{ alignItems: 'center', width: 76 }}
                >
                  <Avatar seed={c.avatarColor} label={c.displayName} size={56} />
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 12,
                      marginTop: 8,
                      color: Colors.text,
                      fontFamily: 'Inter_500Medium',
                    }}
                  >
                    {c.displayName.split(' ')[0]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={[sectionLabel, { marginTop: 24 }]}>ALL</Text>
            <View
              style={{
                backgroundColor: Colors.surface,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: Colors.border,
                paddingHorizontal: 12,
              }}
            >
              {MOCK_CONTACTS.map((c, i) => (
                <Pressable
                  key={c.username}
                  onPress={() => {
                    setRecipient({
                      name: c.displayName,
                      seed: c.avatarColor,
                      isExternal: false,
                    });
                    setStep('amount');
                  }}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    opacity: pressed ? 0.6 : 1,
                    borderBottomWidth: i < MOCK_CONTACTS.length - 1 ? 1 : 0,
                    borderBottomColor: Colors.border,
                  })}
                >
                  <Avatar seed={c.avatarColor} label={c.displayName} size={40} />
                  <View style={{ marginLeft: 12 }}>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: '600',
                        color: Colors.text,
                        fontFamily: 'Inter_600SemiBold',
                      }}
                    >
                      {c.displayName}
                    </Text>
                    <Text style={{ color: Colors.textMuted, fontSize: 13 }}>
                      {c.username}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <View style={{ marginTop: 20, paddingHorizontal: 20 }}>
            <Text style={sectionLabel}>USDC ADDRESS</Text>
            <TextInput
              value={externalAddr}
              onChangeText={setExternalAddr}
              placeholder="0x..."
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={{
                backgroundColor: Colors.surface,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 14,
                fontSize: 15,
                color: Colors.text,
                borderWidth: 1,
                borderColor: Colors.border,
                fontFamily: 'Inter_400Regular',
              }}
            />
            <View style={{ marginTop: 20 }}>
              <PrimaryButton
                label="Continue"
                disabled={externalAddr.length < 8}
                onPress={() => {
                  setRecipient({
                    name: `${externalAddr.slice(0, 6)}…${externalAddr.slice(-4)}`,
                    seed: externalAddr,
                    isExternal: true,
                  });
                  setStep('amount');
                }}
              />
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const sectionLabel = {
  fontSize: 12,
  fontWeight: '600' as const,
  color: Colors.textMuted,
  marginBottom: 10,
  fontFamily: 'Inter_600SemiBold',
  letterSpacing: 0.4,
};

const tabStyle = {
  flex: 1,
  paddingVertical: 10,
  alignItems: 'center' as const,
  borderRadius: 12,
  backgroundColor: Colors.surface,
  borderWidth: 1,
  borderColor: Colors.border,
};

const tabActiveStyle = {
  backgroundColor: Colors.accentSoft,
  borderColor: Colors.accent,
};

const tabText = {
  fontSize: 14,
  fontWeight: '600' as const,
  color: Colors.textMuted,
  fontFamily: 'Inter_600SemiBold',
};

const tabTextActive = {
  color: Colors.accent,
};
