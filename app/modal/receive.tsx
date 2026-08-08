import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import QRCode from 'react-native-qrcode-svg';
import { Colors } from '@/constants/Colors';
import { useUserStore } from '@/lib/store/useUserStore';
import { useWalletStore } from '@/lib/store/useWalletStore';
import { useEmbeddedEthereumWallet } from '@/lib/privy';

export default function ReceiveModal() {
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const wallet = useWalletStore((s) => s.wallet);
  const { wallets } = useEmbeddedEthereumWallet();
  const privyAddress = wallets[0]?.address;
  const [tab, setTab] = useState<'usdc' | 'usd'>('usd');

  if (!wallet || !user) return null;

  const copy = async (label: string, value: string) => {
    await Clipboard.setStringAsync(value);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Copied', `${label} copied to clipboard.`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          paddingTop: 12,
        }}
      >
        <Text
          style={{
            fontSize: 24,
            fontWeight: '700',
            color: Colors.text,
            fontFamily: 'Inter_700Bold',
            letterSpacing: -0.5,
          }}
        >
          Receive
        </Text>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: Colors.accent, fontWeight: '600', fontSize: 15 }}>
            Done
          </Text>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', paddingHorizontal: 20, marginTop: 16, gap: 8 }}>
        <Pressable
          onPress={() => setTab('usd')}
          style={[tabStyle, tab === 'usd' && tabActive]}
        >
          <Text style={[tabText, tab === 'usd' && tabTextActive]}>USD wire/ACH</Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('usdc')}
          style={[tabStyle, tab === 'usdc' && tabActive]}
        >
          <Text style={[tabText, tab === 'usdc' && tabTextActive]}>USDC</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        {tab === 'usd' ? (
          <View>
            <Text style={subtitleStyle}>
              Share these with your client. They send a normal ACH or wire — you receive USDC instantly.
            </Text>
            <Field
              label="Account holder"
              value={user.displayName}
              onCopy={() => copy('Account holder', user.displayName)}
            />
            <Field
              label="Bank name"
              value={wallet.virtualBank.bankName}
              onCopy={() =>
                copy('Bank name', wallet.virtualBank.bankName)
              }
            />
            <Field
              label="Routing number (ACH)"
              value={wallet.virtualBank.routingNumber}
              onCopy={() =>
                copy('Routing number', wallet.virtualBank.routingNumber)
              }
            />
            <Field
              label="Account number"
              value={wallet.virtualBank.accountNumber}
              onCopy={() =>
                copy('Account number', wallet.virtualBank.accountNumber)
              }
            />
          </View>
        ) : (
          <View>
            {/* Testnet chip */}
            <View
              style={{
                alignSelf: 'flex-start',
                backgroundColor: Colors.accentSoft,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                marginBottom: 12,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  color: Colors.accent,
                  fontWeight: '600',
                  fontFamily: 'Inter_600SemiBold',
                  letterSpacing: 0.3,
                }}
              >
                Base Sepolia testnet
              </Text>
            </View>

            <View
              style={{
                alignItems: 'center',
                backgroundColor: '#FFFFFF',
                padding: 24,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: Colors.border,
              }}
            >
              {privyAddress ? (
                <QRCode
                  value={privyAddress}
                  size={200}
                  color={Colors.text}
                  backgroundColor="#FFFFFF"
                />
              ) : (
                <View
                  style={{
                    width: 200,
                    height: 200,
                    backgroundColor: Colors.bg,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: Colors.textMuted, fontSize: 13 }}>
                    Provisioning wallet…
                  </Text>
                </View>
              )}
            </View>

            {/* Address */}
            <View
              style={{
                marginTop: 16,
                backgroundColor: Colors.surface,
                padding: 14,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: Colors.border,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text
                  style={{
                    fontSize: 12,
                    color: Colors.textMuted,
                    fontFamily: 'Inter_500Medium',
                  }}
                >
                  Wallet address
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: Colors.text,
                    marginTop: 4,
                    fontFamily: Platform.select({
                      ios: 'Menlo',
                      android: 'monospace',
                    }),
                  }}
                  numberOfLines={1}
                  ellipsizeMode="middle"
                >
                  {privyAddress ?? '0x…'}
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  privyAddress && copy('Wallet address', privyAddress)
                }
                hitSlop={12}
                disabled={!privyAddress}
              >
                <Text
                  style={{
                    color: privyAddress ? Colors.accent : Colors.textMuted,
                    fontWeight: '600',
                    fontSize: 14,
                  }}
                >
                  Copy
                </Text>
              </Pressable>
            </View>

            {/* Warning */}
            <Text
              style={{
                marginTop: 16,
                fontSize: 13,
                color: Colors.negative,
                lineHeight: 19,
                fontFamily: 'Inter_500Medium',
              }}
            >
              Send USDC on Base Sepolia only. Other chains will be lost.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  label,
  value,
  onCopy,
}: {
  label: string;
  value: string;
  onCopy: () => void;
}) {
  return (
    <View
      style={{
        marginTop: 16,
        backgroundColor: Colors.surface,
        padding: 14,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.border,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 12,
            color: Colors.textMuted,
            fontFamily: 'Inter_500Medium',
          }}
        >
          {label}
        </Text>
        <Text
          style={{
            fontSize: 16,
            color: Colors.text,
            marginTop: 4,
            fontFamily: 'Inter_600SemiBold',
            fontVariant: ['tabular-nums'],
          }}
        >
          {value}
        </Text>
      </View>
      <Pressable onPress={onCopy} hitSlop={12}>
        <Text style={{ color: Colors.accent, fontWeight: '600', fontSize: 14 }}>
          Copy
        </Text>
      </Pressable>
    </View>
  );
}

const subtitleStyle = {
  fontSize: 14,
  color: Colors.textMuted,
  lineHeight: 20,
  fontFamily: 'Inter_400Regular',
  marginBottom: 8,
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

const tabActive = {
  backgroundColor: Colors.accentSoft,
  borderColor: Colors.accent,
};

const tabText = {
  fontSize: 14,
  fontWeight: '600' as const,
  color: Colors.textMuted,
  fontFamily: 'Inter_600SemiBold',
};

const tabTextActive = { color: Colors.accent };

const networkPill = {
  paddingHorizontal: 14,
  paddingVertical: 8,
  borderRadius: 999,
  borderWidth: 1,
  borderColor: Colors.border,
  backgroundColor: Colors.surface,
};
