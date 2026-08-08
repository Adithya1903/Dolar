import '../global.css';
import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { PrivyProvider } from '@privy-io/expo';
import { useUserStore } from '@/lib/store/useUserStore';
import { useAppSync } from '@/lib/store/useSync';
import { useChainSync } from '@/hooks/useChainSync';
import { SupabaseSessionBridge } from '@/components/SupabaseSessionBridge';
import { Colors } from '@/constants/Colors';

const PRIVY_APP_ID = process.env.EXPO_PUBLIC_PRIVY_APP_ID!;
const PRIVY_CLIENT_ID = process.env.EXPO_PUBLIC_PRIVY_CLIENT_ID!;

export default function RootLayout() {
  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      clientId={PRIVY_CLIENT_ID}
      config={{
        embedded: {
          ethereum: { createOnLogin: 'all-users' },
        },
      }}
    >
      <SupabaseSessionBridge />
      <InnerLayout />
    </PrivyProvider>
  );
}

function InnerLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const user = useUserStore((s) => s.user);
  const hydrated = useUserStore((s) => s.hydrated);
  const segments = useSegments();
  const router = useRouter();

  useAppSync();
  useChainSync();

  useEffect(() => {
    if (!hydrated || !fontsLoaded) return;
    const inAuth = segments[0] === '(auth)';
    if (!user && !inAuth) {
      router.replace('/(auth)/onboarding');
    } else if (user && inAuth) {
      router.replace('/(tabs)');
    }
  }, [user, hydrated, fontsLoaded, segments, router]);

  if (!fontsLoaded || !hydrated) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: Colors.bg,
        }}
      >
        <ActivityIndicator color={Colors.accent} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: Colors.bg }}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.bg },
        }}
      >
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="modal/receive"
          options={{ presentation: 'modal', headerShown: false }}
        />
        <Stack.Screen
          name="modal/profile"
          options={{ presentation: 'modal', headerShown: false }}
        />
        <Stack.Screen
          name="modal/transaction/[id]"
          options={{ presentation: 'modal', headerShown: false }}
        />
      </Stack>
    </GestureHandlerRootView>
  );
}
