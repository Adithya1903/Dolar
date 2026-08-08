# Dolar

A USD-denominated dollar neobank for Argentine freelancers earning USD from foreign clients. Get paid in USD, spend in pesos, earn yield while you sleep — all from one app.

This is a **mock-first interactive demo**. No real money, no real KYC, no real crypto. Every external integration is stubbed in `lib/api/mockApi.ts` with simulated network latency, so swapping in real services later is mechanical.

## Run on your phone (Expo Go)

```bash
npm install --legacy-peer-deps
npx expo start
```

Scan the QR with the Expo Go app on iOS or Android. The bundle is also tested with `npx expo export --platform ios`.

## Project layout

```
app/
  _layout.tsx              Root stack + auth gate + font loading
  (auth)/
    _layout.tsx
    onboarding.tsx         3-step: welcome → name → email
  (tabs)/
    _layout.tsx            Bottom tab bar (Home / Send / Card / Earn)
    index.tsx              Home — balance, stats, activity feed
    send.tsx               Recipient → amount → confirm flow
    card.tsx               Virtual card visual + spending + freeze
    earn.tsx               Yield toggle + projection + chart
  modal/
    receive.tsx            QR + virtual US bank rails
    profile.tsx            Account / security / support / sign out
    transaction/[id].tsx   Transaction detail
components/                Balance, TransactionRow, VirtualCard, Avatar, AmountInput, YieldChart, PrimaryButton, EmptyState
lib/
  api/
    mockApi.ts             ALL mock async functions live here
    types.ts
  store/
    useUserStore.ts        Persisted via AsyncStorage
    useWalletStore.ts
    useTransactionsStore.ts
  utils/
    formatCurrency.ts
    formatTime.ts
    yieldCalculator.ts
constants/
  Colors.ts
  Spacing.ts
```

## Demo / dev menu

On the Home screen, **long-press the "Dolar" wordmark** in the top bar to reveal a hidden dev menu:

- Simulate $4,000 client payment
- Simulate $50 card spend
- Reset everything

The wallet is seeded after onboarding with $4,000 USDC, an active virtual Visa, and 7 sample transactions (mix of incoming USD wires, peso card purchases, and yield accruals).

## Design system

| Token        | Value                                    |
|--------------|------------------------------------------|
| `bg`         | `#FAFAF7` warm off-white                 |
| `surface`    | `#FFFFFF`                                |
| `text`       | `#0A0A0A`                                |
| `accent`     | `#2F6B3E` deep dollar-green              |
| `accentSoft` | `#E8F1EA`                                |
| `negative`   | `#C4322F`                                |
| Card grad.   | `#1A4D2E → #5C8D5E`                      |

Inter for typography (400/500/600/700). Numbers use `font-variant: tabular-nums` everywhere balances and amounts appear, so they never jitter as digits change.

## Live yield ticking

`useWalletStore.tickYield()` calls `accrueYield(...)` from the mock API every second on the Home screen. The displayed balance briefly flips to 4-decimal precision while it accrues, giving the "your money is working" feeling, then settles to 2 decimals when paused. The math is `principal * apy * (elapsedMs / yearMs)` — exactly what a real T-bill rebase would yield day-of.

## Architecture: mocks → real integrations

Every mock in `lib/api/mockApi.ts` has a 1:1 mapping to a real-world counterpart. Swap them in this order:

| Layer       | Mock function                       | Real integration                                       |
|-------------|-------------------------------------|--------------------------------------------------------|
| Auth + wallet | `signUp`, `createInitialWallet`   | **Privy** — embedded wallets, email auth, recovery     |
| USD on-ramp | `receiveMoney` (virtual bank)       | **Bridge** — virtual ACH/wire account → USDC           |
| Sending     | `sendMoney`                         | **Privy** signing + Bridge or direct USDC transfer     |
| Card        | `createInitialCard`, `simulateCardSpend`, `freezeCard` | **Pomelo** — LATAM card issuing, FX, controls   |
| Yield       | `toggleYield`, `accrueYield`        | **BlackRock BUIDL** via Securitize (tokenized T-bills) |

Each function already accepts a clean argument shape; call sites only need their import path changed. The Zustand stores never touch the mock layer directly outside of these calls, so the swap is mechanical.

## v2 roadmap

- Real KYC (Persona) + sanctions screening
- Per-merchant FX preview before tap-to-pay
- Recurring invoices / payment links
- Spend categorization and monthly reports
- iOS/Android push for incoming payments
- Lottie checkmark on send + skeleton loading states
- E2E test suite (Maestro)

## Notes

- `--legacy-peer-deps` is required because `react-native-qrcode-svg` lists older React peers; this is harmless.
- Dev menu lives only in development demo flows — remove `setDevOpen` and the long-press handler before shipping to TestFlight.
- The word "crypto" appears nowhere user-facing. "USDC" appears only in the Receive modal under its dedicated tab. Everywhere else it's "your dollars" / "your balance" / "USD".
