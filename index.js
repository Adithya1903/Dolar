// This file is the app's true entry point (see "main" in package.json).
//
// We MUST polyfill crypto.getRandomValues before any other code loads —
// Expo Router evaluates every route file eagerly at startup, and several of
// them transitively import @privy-io/expo, which evaluates `jose` at
// module-load time, which calls crypto.getRandomValues. If the polyfill
// runs in app/_layout.tsx instead, it's already too late.
import 'react-native-get-random-values';

import 'expo-router/entry';
