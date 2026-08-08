import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/Colors';
import { PrimaryButton } from '@/components/PrimaryButton';
import {
  usePrivy,
  useLoginWithEmail,
  useEmbeddedEthereumWallet,
} from '@/lib/privy';
import { supabase } from '@/lib/supabase';
import { useUserStore } from '@/lib/store/useUserStore';
import { useWalletStore } from '@/lib/store/useWalletStore';

type Phase = 'welcome' | 'name' | 'email' | 'otp';

export default function Onboarding() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('welcome');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { sendCode, loginWithCode } = useLoginWithEmail();
  const { user: privyUser, isReady, logout: privyLogout } = usePrivy();
  const { wallets } = useEmbeddedEthereumWallet();
  const [resumeChecked, setResumeChecked] = useState(false);

  // Resolve a pending finalize once Privy login + wallet provisioning lands.
  // We hold the resolver here because Privy's loginWithCode resolves before the
  // embedded wallet finishes provisioning, and useEmbeddedEthereumWallet only
  // updates after a re-render.
  const finalizeRef = useRef<{
    waiting: boolean;
    cancel: () => void;
  }>({ waiting: false, cancel: () => {} });

  useEffect(() => {
    return () => finalizeRef.current.cancel();
  }, []);

  // Resume path: if Privy already has a session (from a prior attempt or a
  // returning user), check Supabase. If user row exists, hydrate + route.
  // If row missing, drop them into the name step so they can complete signup
  // without re-authing — Privy's loginWithCode would reject anyway.
  useEffect(() => {
    if (resumeChecked) return;
    if (!isReady) return;
    setResumeChecked(true);
    if (!privyUser?.id) return;

    (async () => {
      try {
        const { data } = await supabase
          .from('users')
          .select('*')
          .eq('auth_id', privyUser.id)
          .maybeSingle();

        if (data) {
          // Returning user — hydrate and route. Wallet hydrates via useAppSync.
          useUserStore.getState().setUser({
            id: data.id,
            username: data.username,
            displayName: data.display_name,
            email: data.email,
            avatarColor: data.avatar_color,
            country: data.country,
            createdAt: new Date(data.created_at).getTime(),
          });
          router.replace('/(tabs)');
        } else {
          // Privy session exists but no Supabase row — half-finished signup.
          // Pre-fill email from Privy if available; otherwise drop into name step.
          const linkedEmail = (privyUser as any)?.email?.address ?? email;
          if (linkedEmail) setEmail(linkedEmail);
          setPhase('name');
        }
      } catch (err) {
        console.warn('[onboarding] resume check failed', err);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, privyUser?.id]);

  const stepIndex = phase === 'welcome' ? 0 : phase === 'name' ? 1 : 2;

  const advance = (next: Phase) => {
    Keyboard.dismiss();
    Haptics.selectionAsync();
    setErrorMsg(null);
    setPhase(next);
  };

  const handleSendCode = async () => {
    if (!email.includes('@')) return;

    // Already-authed-but-no-Supabase-row path: skip OTP, finalize directly.
    if (privyUser?.id) {
      setLoading(true);
      setErrorMsg(null);
      try {
        await finalizeAccount(privyUser.id);
      } catch (e: any) {
        setErrorMsg(e?.message ?? 'Something went wrong.');
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      await sendCode({ email: email.trim() });
      Haptics.selectionAsync();
      setPhase('otp');
    } catch (e: any) {
      setErrorMsg(e?.message ?? 'Could not send code. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const finalizeAccount = async (privyDid: string) => {
    // Poll for embedded wallet provisioning (up to 10s)
    let cancelled = false;
    finalizeRef.current = {
      waiting: true,
      cancel: () => {
        cancelled = true;
      },
    };
    const start = Date.now();
    while (Date.now() - start < 10_000) {
      if (cancelled) return;
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 250));
      // Re-read latest from hook closure — wallets array updates on re-render.
      // Bail when address present.
      const addr = wallets[0]?.address;
      if (addr) break;
    }

    const address = wallets[0]?.address;
    if (!address) {
      throw new Error(
        'Setting up your account took longer than expected. Tap to try again.',
      );
    }

    const handle = name.trim().toLowerCase().split(/\s+/)[0] || 'you';

    const { data: userRow, error: userErr } = await supabase
      .from('users')
      .upsert(
        {
          auth_id: privyDid, // verbatim, e.g. "did:privy:..."
          username: `@${handle}`,
          display_name: name.trim(),
          email: email.trim(),
          country: 'AR',
          avatar_color: handle,
        },
        { onConflict: 'auth_id' },
      )
      .select()
      .single();
    if (userErr) throw userErr;

    const { data: walletRow, error: walletErr } = await supabase
      .from('wallets')
      .upsert(
        {
          user_id: userRow.id,
          usdc_address: address,
          balance_usdc: 0,
          yield_enabled: true,
          apy: 0.04,
          last_yield_accrual_at: new Date().toISOString(),
          virtual_bank_name: 'Lead Bank',
        },
        { onConflict: 'user_id' },
      )
      .select()
      .single();
    if (walletErr) throw walletErr;

    // Real users get NO seed transactions — clean ledger.
    useUserStore.getState().setUser({
      id: userRow.id,
      username: userRow.username,
      displayName: userRow.display_name,
      email: userRow.email,
      avatarColor: userRow.avatar_color,
      country: userRow.country,
      createdAt: new Date(userRow.created_at).getTime(),
    });
    useWalletStore.getState().setWallet({
      userId: walletRow.user_id,
      balanceUsdc: Number(walletRow.balance_usdc),
      yieldEnabled: walletRow.yield_enabled,
      apy: Number(walletRow.apy),
      lastYieldAccrualAt: new Date(walletRow.last_yield_accrual_at).getTime(),
      usdcAddress: walletRow.usdc_address,
      virtualBank: {
        routingNumber: walletRow.virtual_bank_routing ?? '',
        accountNumber: walletRow.virtual_bank_account ?? '',
        bankName: walletRow.virtual_bank_name ?? 'Lead Bank',
      },
    });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace('/(tabs)');
  };

  const handleVerifyCode = async () => {
    if (code.length < 4) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      await loginWithCode({ code: code.trim() });
      finalizeRef.current.waiting = true;
    } catch (e: any) {
      const msg: string = e?.message ?? '';
      // Privy refuses loginWithCode if a session already exists. That's our
      // case here — fall through and finalize against the existing user.
      if (
        msg.toLowerCase().includes('already logged in') &&
        privyUser?.id
      ) {
        finalizeRef.current.waiting = true;
        return;
      }
      setErrorMsg(msg || 'Invalid code. Try again.');
      setLoading(false);
    }
  };

  // Trigger finalize once Privy user is available and we're awaiting it.
  useEffect(() => {
    if (!finalizeRef.current.waiting) return;
    if (!privyUser?.id) return;
    finalizeRef.current.waiting = false;
    finalizeAccount(privyUser.id)
      .catch((e: Error) => {
        setErrorMsg(e.message ?? 'Something went wrong.');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [privyUser?.id]);

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: Colors.bg }}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        {/* Step indicator */}
        <View
          style={{
            alignSelf: 'center',
            flexDirection: 'row',
            gap: 6,
            marginTop: 8,
          }}
        >
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={{
                width: i === stepIndex ? 20 : 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: i === stepIndex ? Colors.accent : Colors.border,
              }}
            />
          ))}
        </View>

        {phase === 'welcome' && (
          <View style={{ flex: 1, padding: 24, paddingBottom: 32 }}>
            <View style={{ marginTop: 80 }}>
              <Text style={{ fontSize: 64, fontWeight: '700', color: Colors.accent, fontFamily: 'Inter_700Bold', letterSpacing: -2 }}>
                Dolar
              </Text>
              <Text style={{ fontSize: 22, color: Colors.text, marginTop: 16, lineHeight: 30, fontFamily: 'Inter_500Medium', letterSpacing: -0.4 }}>
                The dollar account that came with your remote job.
              </Text>
              <Text style={{ fontSize: 15, color: Colors.textMuted, marginTop: 16, lineHeight: 22, fontFamily: 'Inter_400Regular' }}>
                Get paid in USD by clients abroad. Spend in pesos at home. Earn yield while you sleep.
              </Text>
            </View>
            <View style={{ flex: 1 }} />
            <PrimaryButton label="Get started" onPress={() => advance('name')} />
          </View>
        )}

        {phase === 'name' && (
          <View style={{ flex: 1, padding: 24, paddingBottom: 32, justifyContent: 'space-between' }}>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <Text style={titleStyle}>What should we call you?</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={Colors.textMuted}
                autoFocus
                style={inputStyle}
                returnKeyType="next"
                onSubmitEditing={() => name.trim() && advance('email')}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton label="Back" variant="ghost" onPress={() => advance('welcome')} />
              </View>
              <View style={{ flex: 2 }}>
                <PrimaryButton
                  label="Continue"
                  onPress={() => advance('email')}
                  disabled={!name.trim()}
                />
              </View>
            </View>
          </View>
        )}

        {phase === 'email' && (
          <View style={{ flex: 1, padding: 24, paddingBottom: 32, justifyContent: 'space-between' }}>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <Text style={titleStyle}>Where can we reach you?</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@email.com"
                placeholderTextColor={Colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
                style={inputStyle}
                returnKeyType="done"
                onSubmitEditing={handleSendCode}
              />
              {errorMsg && <ErrorLine message={errorMsg} />}
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton label="Back" variant="ghost" onPress={() => advance('name')} />
              </View>
              <View style={{ flex: 2 }}>
                <PrimaryButton
                  label="Send code"
                  onPress={handleSendCode}
                  loading={loading}
                  disabled={!email.includes('@')}
                />
              </View>
            </View>
          </View>
        )}

        {phase === 'otp' && (
          <View style={{ flex: 1, padding: 24, paddingBottom: 32, justifyContent: 'space-between' }}>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <Text style={titleStyle}>Enter the 6-digit code</Text>
              <Text
                style={{
                  fontSize: 14,
                  color: Colors.textMuted,
                  marginTop: 8,
                  fontFamily: 'Inter_400Regular',
                }}
              >
                Sent to {email}
              </Text>
              <TextInput
                value={code}
                onChangeText={setCode}
                placeholder="123456"
                placeholderTextColor={Colors.textMuted}
                keyboardType="number-pad"
                autoFocus
                maxLength={6}
                style={{ ...inputStyle, fontSize: 28, letterSpacing: 6 }}
                returnKeyType="done"
                onSubmitEditing={handleVerifyCode}
              />
              {errorMsg && <ErrorLine message={errorMsg} />}
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label="Back"
                  variant="ghost"
                  onPress={() => advance('email')}
                />
              </View>
              <View style={{ flex: 2 }}>
                <PrimaryButton
                  label="Verify & finish"
                  onPress={handleVerifyCode}
                  loading={loading}
                  disabled={code.length < 4}
                />
              </View>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ErrorLine({ message }: { message: string }) {
  return (
    <Text
      style={{
        marginTop: 16,
        color: Colors.negative,
        fontSize: 14,
        fontFamily: 'Inter_500Medium',
      }}
    >
      {message}
    </Text>
  );
}

const titleStyle = {
  fontSize: 28,
  fontWeight: '700' as const,
  color: Colors.text,
  fontFamily: 'Inter_700Bold',
  letterSpacing: -0.8,
};

const inputStyle = {
  marginTop: 24,
  fontSize: 22,
  paddingVertical: 12,
  borderBottomWidth: 1.5,
  borderBottomColor: Colors.border,
  color: Colors.text,
  fontFamily: 'Inter_500Medium',
};
