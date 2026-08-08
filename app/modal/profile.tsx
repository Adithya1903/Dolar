import React from 'react';
import { View, Text, ScrollView, Pressable, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/Colors';
import { Avatar } from '@/components/Avatar';
import { useUserStore } from '@/lib/store/useUserStore';
import { useWalletStore } from '@/lib/store/useWalletStore';
import { useTransactionsStore } from '@/lib/store/useTransactionsStore';
import { usePrivy } from '@/lib/privy';

export default function ProfileModal() {
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const { logout } = usePrivy();

  if (!user) return null;

  // TODO: Returning users should land on /(auth)/sign-in (email-only),
  // not full onboarding. Split flow in follow-up PR.
  const signOut = () =>
    Alert.alert('Sign out?', 'You can sign back in any time.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          try {
            await logout();
          } catch (e) {
            console.warn('[profile] privy logout failed', e);
          }
          useUserStore.getState().clear();
          useWalletStore.getState().clear();
          useTransactionsStore.getState().clear();
          router.replace('/(auth)/onboarding');
        },
      },
    ]);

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
          Profile
        </Text>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: Colors.accent, fontWeight: '600', fontSize: 15 }}>
            Done
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <View style={{ alignItems: 'center', marginVertical: 16 }}>
          <Avatar seed={user.avatarColor} label={user.displayName} size={80} />
          <Text
            style={{
              fontSize: 22,
              fontWeight: '700',
              marginTop: 12,
              color: Colors.text,
              fontFamily: 'Inter_700Bold',
              letterSpacing: -0.4,
            }}
          >
            {user.displayName}
          </Text>
          <Text style={{ color: Colors.textMuted, marginTop: 2 }}>{user.username}</Text>
        </View>

        <Section title="Manage account">
          <Row label="Name" value={user.displayName} />
          <Row label="Email" value={user.email} />
          <Row label="Country" value="Argentina" last />
        </Section>

        <Section title="Security">
          <ToggleRow label="Biometric login" />
          <Row label="Change PIN" value="" last />
        </Section>

        <Section title="Support">
          <Row label="Help center" value="" />
          <Row label="Terms" value="" />
          <Row label="Privacy" value="" last />
        </Section>

        <Pressable
          onPress={signOut}
          style={({ pressed }) => ({
            marginTop: 24,
            padding: 16,
            alignItems: 'center',
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text
            style={{
              color: Colors.negative,
              fontSize: 16,
              fontWeight: '600',
              fontFamily: 'Inter_600SemiBold',
            }}
          >
            Sign out
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 20 }}>
      <Text
        style={{
          fontSize: 12,
          fontWeight: '700',
          color: Colors.textMuted,
          marginBottom: 8,
          paddingHorizontal: 4,
          letterSpacing: 0.4,
          fontFamily: 'Inter_700Bold',
        }}
      >
        {title.toUpperCase()}
      </Text>
      <View
        style={{
          backgroundColor: Colors.surface,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: Colors.border,
        }}
      >
        {children}
      </View>
    </View>
  );
}

function Row({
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
        paddingVertical: 14,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: Colors.border,
      }}
    >
      <Text style={{ fontSize: 15, color: Colors.text, fontFamily: 'Inter_500Medium' }}>
        {label}
      </Text>
      <Text style={{ fontSize: 15, color: Colors.textMuted }}>{value || '›'}</Text>
    </View>
  );
}

function ToggleRow({ label }: { label: string }) {
  const [on, setOn] = React.useState(true);
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
      }}
    >
      <Text style={{ fontSize: 15, color: Colors.text, fontFamily: 'Inter_500Medium' }}>
        {label}
      </Text>
      <Switch
        value={on}
        onValueChange={setOn}
        trackColor={{ true: Colors.accent, false: Colors.border }}
      />
    </View>
  );
}
