import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/Colors';
import { Avatar } from '@/components/Avatar';
import { Balance } from '@/components/Balance';
import { TransactionRow } from '@/components/TransactionRow';
import { PrimaryButton } from '@/components/PrimaryButton';
import { EmptyState } from '@/components/EmptyState';
import { useUserStore } from '@/lib/store/useUserStore';
import { useWalletStore } from '@/lib/store/useWalletStore';
import { useTransactionsStore } from '@/lib/store/useTransactionsStore';
import {
  receiveMoney,
  simulateCardSpend,
} from '@/lib/api/mockApi';
import { supabase } from '@/lib/supabase';
import { usePrivy } from '@/lib/privy';
import { formatUsd } from '@/lib/utils/formatCurrency';

export default function HomeScreen() {
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const wallet = useWalletStore((s) => s.wallet);
  const transactions = useTransactionsStore((s) => s.transactions);
  const tickYield = useWalletStore((s) => s.tickYield);
  const { user: privyUser, logout: privyLogout } = usePrivy();

  const [refreshing, setRefreshing] = useState(false);
  const [devOpen, setDevOpen] = useState(false);
  const yieldStartRef = useRef<number | null>(null);
  const [todayYield, setTodayYield] = useState(0);

  // Live yield ticking — every second.
  useEffect(() => {
    if (!wallet?.yieldEnabled) return;
    yieldStartRef.current = wallet.balanceUsdc;
    const id = setInterval(() => {
      const gained = tickYield();
      if (gained > 0) {
        setTodayYield((y) => y + gained);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [wallet?.yieldEnabled, tickYield]);

  // Compute "this month" stats from transaction history
  const stats = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    let earned = 0,
      spent = 0,
      yieldEarned = 0;
    for (const t of transactions) {
      if (t.createdAt < monthStart) continue;
      if (t.type === 'receive') earned += t.amountUsd;
      else if (t.type === 'card_spend' || t.type === 'send')
        spent += -t.amountUsd;
      else if (t.type === 'yield') yieldEarned += t.amountUsd;
    }
    return { earned, spent, yieldEarned };
  }, [transactions]);

  const onRefresh = async () => {
    setRefreshing(true);
    await new Promise((r) => setTimeout(r, 600));
    setRefreshing(false);
  };

  const dev = {
    receive: async () => {
      const tx = await receiveMoney('Acme Inc', 4000, 'April invoice · USD wire');
      useTransactionsStore.getState().prepend(tx);
      useWalletStore.getState().adjustBalance(tx.amountUsd);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setDevOpen(false);
    },
    spend: async () => {
      const tx = await simulateCardSpend('Carrefour', 62500); // ARS 62,500 ≈ $50
      useTransactionsStore.getState().prepend(tx);
      useWalletStore.getState().adjustBalance(tx.amountUsd);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setDevOpen(false);
    },
    reset: async () => {
      Alert.alert(
        'Reset everything?',
        'Wipes your account on the server and signs you out.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Reset',
            style: 'destructive',
            onPress: async () => {
              const did = privyUser?.id;
              if (did) {
                try {
                  await supabase.rpc('dev_wipe_user', {
                    target_auth_id: did,
                  });
                } catch (err) {
                  console.warn('[reset] dev_wipe_user not available:', err);
                }
              }
              try {
                await privyLogout();
              } catch (err) {
                console.warn('[reset] privy logout failed:', err);
              }
              useUserStore.getState().clear();
              useWalletStore.getState().clear();
              useTransactionsStore.getState().clear();
              setTodayYield(0);
              setDevOpen(false);
              router.replace('/(auth)/onboarding');
            },
          },
        ],
      );
    },
  };

  if (!wallet || !user) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
        <EmptyState title="Setting up your account…" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.accent}
          />
        }
      >
        {/* Top bar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: 8,
          }}
        >
          <Pressable onPress={() => router.push('/modal/profile')}>
            <Avatar seed={user.avatarColor} label={user.displayName} size={36} />
          </Pressable>

          <Pressable
            onLongPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
              setDevOpen((v) => !v);
            }}
            delayLongPress={500}
          >
            <Text
              style={{
                fontSize: 22,
                fontWeight: '700',
                color: Colors.accent,
                fontFamily: 'Inter_700Bold',
                letterSpacing: -0.5,
              }}
            >
              Dolar
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/modal/profile')}
            style={{ width: 36, alignItems: 'flex-end' }}
          >
            <Text style={{ fontSize: 20 }}>⚙︎</Text>
          </Pressable>
        </View>

        {/* Hero balance card */}
        <View
          style={{
            marginHorizontal: 20,
            marginTop: 8,
            backgroundColor: Colors.surface,
            borderRadius: 20,
            padding: 24,
            borderWidth: 1,
            borderColor: Colors.border,
          }}
        >
          <Balance amount={wallet.balanceUsdc} todayYield={todayYield} />

          <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label="Receive"
                variant="secondary"
                onPress={() => router.push('/modal/receive')}
              />
            </View>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label="Send"
                onPress={() => router.push('/(tabs)/send')}
              />
            </View>
          </View>
        </View>

        {/* Dev menu */}
        {devOpen && (
          <View
            style={{
              marginHorizontal: 20,
              marginTop: 12,
              padding: 16,
              backgroundColor: '#FFF6E5',
              borderRadius: 16,
              borderWidth: 1,
              borderColor: '#F0DCA8',
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: '700',
                color: '#7A5A0E',
                marginBottom: 8,
                fontFamily: 'Inter_700Bold',
                letterSpacing: 0.5,
              }}
            >
              DEV MENU
            </Text>
            <View style={{ gap: 8 }}>
              <Pressable onPress={dev.receive} style={devBtn}>
                <Text style={devBtnText}>Simulate $4,000 client payment</Text>
              </Pressable>
              <Pressable onPress={dev.spend} style={devBtn}>
                <Text style={devBtnText}>Simulate $50 card spend</Text>
              </Pressable>
              <Pressable onPress={dev.reset} style={devBtn}>
                <Text style={[devBtnText, { color: Colors.negative }]}>
                  Reset everything
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* This month stats */}
        <Text style={sectionLabel}>This month</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
        >
          <StatCard label="Earned" value={formatUsd(stats.earned)} positive />
          <StatCard label="Spent" value={formatUsd(stats.spent)} />
          <StatCard
            label="Yield earned"
            value={formatUsd(stats.yieldEarned)}
            positive
          />
        </ScrollView>

        {/* Activity */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: 20,
            marginTop: 28,
            marginBottom: 4,
          }}
        >
          <Text
            style={{
              fontSize: 18,
              fontWeight: '700',
              color: Colors.text,
              fontFamily: 'Inter_700Bold',
              letterSpacing: -0.3,
            }}
          >
            Activity
          </Text>
          <Pressable onPress={() => {}}>
            <Text
              style={{
                color: Colors.accent,
                fontSize: 14,
                fontWeight: '600',
                fontFamily: 'Inter_600SemiBold',
              }}
            >
              See all
            </Text>
          </Pressable>
        </View>

        <View
          style={{
            marginHorizontal: 20,
            marginTop: 4,
            backgroundColor: Colors.surface,
            borderRadius: 20,
            paddingHorizontal: 16,
            paddingVertical: 4,
            borderWidth: 1,
            borderColor: Colors.border,
          }}
        >
          {transactions.length === 0 ? (
            <EmptyState
              emoji="✨"
              title="No activity yet"
              subtitle="Your incoming payments and card purchases will appear here."
            />
          ) : (
            transactions.slice(0, 8).map((tx, i) => (
              <View key={tx.id}>
                <TransactionRow
                  tx={tx}
                  onPress={() => router.push(`/modal/transaction/${tx.id}`)}
                />
                {i < Math.min(transactions.length, 8) - 1 && (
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
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive?: boolean;
}) {
  return (
    <View
      style={{
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 14,
        minWidth: 140,
        borderWidth: 1,
        borderColor: Colors.border,
      }}
    >
      <Text
        style={{
          color: Colors.textMuted,
          fontSize: 12,
          fontWeight: '500',
          fontFamily: 'Inter_500Medium',
          letterSpacing: 0.2,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          color: positive ? Colors.positive : Colors.text,
          fontSize: 20,
          fontWeight: '700',
          fontFamily: 'Inter_700Bold',
          marginTop: 6,
          fontVariant: ['tabular-nums'],
          letterSpacing: -0.5,
        }}
      >
        {value}
      </Text>
    </View>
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
  textTransform: 'uppercase' as const,
};

const devBtn = {
  paddingVertical: 10,
  paddingHorizontal: 12,
  backgroundColor: '#FFF',
  borderRadius: 10,
  borderWidth: 1,
  borderColor: '#F0DCA8',
};

const devBtnText = {
  fontSize: 14,
  fontWeight: '600' as const,
  color: Colors.text,
  fontFamily: 'Inter_600SemiBold',
};
