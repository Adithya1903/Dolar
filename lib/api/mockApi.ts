/**
 * Supabase-backed API. Function names preserved so screens are untouched.
 * The "mock" filename is kept to avoid an import sweep — rename to api.ts later.
 *
 * Mapping to real integrations:
 *   signUp / createInitialWallet  -> Privy (auth_id becomes Privy sub)
 *   getWallet / sendMoney         -> Privy + Bridge
 *   simulateCardSpend / getCard   -> Pomelo
 *   accrueYield / toggleYield     -> BlackRock BUIDL via Securitize
 */
import { supabase } from '../supabase';
import { setDevAuthId, getDevAuthId } from '../devAuth';
import {
  User, Wallet, Card, Transaction, DolarContact,
} from './types';

const FX_RATE_USD_ARS = 1250;
export const fxUsdToArs = FX_RATE_USD_ARS;

export const MOCK_CONTACTS: DolarContact[] = [
  { username: '@sofia_design', displayName: 'Sofía Méndez',  avatarColor: 'sofia' },
  { username: '@lucas_dev',    displayName: 'Lucas Romero',  avatarColor: 'lucas' },
  { username: '@valen_writes', displayName: 'Valentina Paz', avatarColor: 'valen' },
  { username: '@mati_ops',     displayName: 'Matías Álvarez', avatarColor: 'mati' },
];

const mockAddress = () =>
  '0x' + Array.from({ length: 40 }, () =>
    '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');

const mockDigits = (n: number) =>
  Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');

const newAuthId = () =>
  'dev_' + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2));

// ─── Row mappers ───────────────────────────────────────────────────────────

const rowToUser = (r: any): User => ({
  id: r.id,
  username: r.username,
  displayName: r.display_name,
  email: r.email,
  avatarColor: r.avatar_color,
  country: r.country,
  createdAt: new Date(r.created_at).getTime(),
});

const rowToWallet = (r: any): Wallet => ({
  userId: r.user_id,
  balanceUsdc: Number(r.balance_usdc),
  yieldEnabled: r.yield_enabled,
  apy: Number(r.apy),
  lastYieldAccrualAt: new Date(r.last_yield_accrual_at).getTime(),
  usdcAddress: r.usdc_address,
  virtualBank: {
    routingNumber: r.virtual_bank_routing,
    accountNumber: r.virtual_bank_account,
    bankName: r.virtual_bank_name,
  },
});

const rowToCard = (r: any): Card => ({
  userId: r.user_id,
  last4: r.last4,
  expMonth: r.exp_month,
  expYear: r.exp_year,
  network: r.network,
  status: r.status,
  monthlySpendUsd: Number(r.monthly_spend_usd),
});

export const rowToTx = (r: any): Transaction => ({
  id: r.id,
  type: r.type,
  amountUsd: Number(r.amount_usd),
  status: r.status,
  counterparty: r.counterparty_name
    ? {
        name: r.counterparty_name,
        avatarColor: r.counterparty_color ?? r.counterparty_name,
        isExternal: !!r.counterparty_external,
      }
    : undefined,
  description: r.description ?? undefined,
  merchantName: r.merchant_name ?? undefined,
  pesoAmount: r.peso_amount != null ? Number(r.peso_amount) : undefined,
  fxRate: r.fx_rate != null ? Number(r.fx_rate) : undefined,
  createdAt: new Date(r.created_at).getTime(),
});

// ─── Auth + signup ─────────────────────────────────────────────────────────

export async function signUp(displayName: string, email: string): Promise<User> {
  const handle = displayName.trim().toLowerCase().split(/\s+/)[0] || 'you';
  const authId = newAuthId();
  setDevAuthId(authId);

  const { data, error } = await supabase
    .from('users')
    .insert({
      auth_id: authId,
      username: `@${handle}`,
      display_name: displayName.trim(),
      email: email.trim(),
      country: 'AR',
      avatar_color: handle,
    })
    .select()
    .single();
  if (error) throw error;
  return rowToUser(data);
}

// ─── Wallet ────────────────────────────────────────────────────────────────

export async function createInitialWallet(userId: string): Promise<Wallet> {
  const { data, error } = await supabase
    .from('wallets')
    .upsert({
      user_id: userId,
      balance_usdc: 4000,
      yield_enabled: true,
      apy: 0.04,
      last_yield_accrual_at: new Date().toISOString(),
      usdc_address: mockAddress(),
      virtual_bank_routing: mockDigits(9),
      virtual_bank_account: mockDigits(12),
      virtual_bank_name: 'Lead Bank',
    })
    .select()
    .single();
  if (error) throw error;

  // Seed sample transactions on first wallet creation. Idempotent-ish: if
  // transactions already exist for this user, skip.
  const { count } = await supabase
    .from('transactions')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);
  if (!count) {
    await seedDatabase(userId);
  }

  return rowToWallet(data);
}

export async function getWallet(): Promise<Wallet | null> {
  const { data, error } = await supabase.from('wallets').select('*').maybeSingle();
  if (error) throw error;
  return data ? rowToWallet(data) : null;
}

export async function toggleYield(enabled: boolean): Promise<void> {
  const { error } = await supabase
    .from('wallets')
    .update({
      yield_enabled: enabled,
      last_yield_accrual_at: new Date().toISOString(),
    })
    .not('user_id', 'is', null); // RLS scopes to current user
  if (error) throw error;
}

// ─── Card ──────────────────────────────────────────────────────────────────

export async function createInitialCard(userId: string): Promise<Card> {
  const { data, error } = await supabase
    .from('cards')
    .upsert({
      user_id: userId,
      last4: '4242',
      exp_month: 11,
      exp_year: 29,
      network: 'visa',
      status: 'active',
      monthly_spend_usd: 0,
    })
    .select()
    .single();
  if (error) throw error;
  return rowToCard(data);
}

export async function getCard(): Promise<Card | null> {
  const { data, error } = await supabase.from('cards').select('*').maybeSingle();
  if (error) throw error;
  return data ? rowToCard(data) : null;
}

// ─── Transactions ──────────────────────────────────────────────────────────

export async function getTransactions(limit = 100): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map(rowToTx);
}

/**
 * Local seed array — kept SYNC because onboarding screens currently call
 *   useTransactionsStore.getState().setAll(buildSeedTransactions())
 * synchronously. Real persistence happens via seedDatabase() below, which
 * createInitialWallet() runs automatically on first wallet creation.
 */
export function buildSeedTransactions(): Transaction[] {
  const now = Date.now();
  const m = 60_000, h = 60 * m, d = 24 * h;
  const seq = () => `tx_seed_${Math.random().toString(36).slice(2)}`;
  return [
    { id: seq(), type: 'receive', amountUsd: 4000, status: 'completed',
      counterparty: { name: 'Acme Inc', avatarColor: 'acme', isExternal: true },
      description: 'March invoice · USD wire', createdAt: now - 2 * h },
    { id: seq(), type: 'yield', amountUsd: 0.44, status: 'completed',
      description: 'Yield · 4.00% APY', createdAt: now - 3 * h },
    { id: seq(), type: 'card_spend', amountUsd: -12.4, status: 'completed',
      merchantName: 'Café Martínez', pesoAmount: 15500, fxRate: FX_RATE_USD_ARS,
      createdAt: now - 1 * d },
    { id: seq(), type: 'receive', amountUsd: 1800, status: 'completed',
      counterparty: { name: 'Linear', avatarColor: 'linear', isExternal: true },
      description: 'February invoice · USD wire', createdAt: now - 9 * d },
    { id: seq(), type: 'card_spend', amountUsd: -28, status: 'completed',
      merchantName: 'Mercado Libre', pesoAmount: 35000, fxRate: FX_RATE_USD_ARS,
      createdAt: now - 12 * d },
    { id: seq(), type: 'send', amountUsd: -120, status: 'completed',
      counterparty: { name: 'Sofía Méndez', avatarColor: 'sofia', isExternal: false },
      description: 'Split: shared coworking', createdAt: now - 14 * d },
    { id: seq(), type: 'yield', amountUsd: 12.9, status: 'completed',
      description: 'Yield · March', createdAt: now - 30 * d },
  ];
}

export async function seedDatabase(userId: string): Promise<void> {
  const seeds = buildSeedTransactions().map((t) => ({
    user_id: userId,
    type: t.type,
    amount_usd: t.amountUsd,
    status: t.status,
    counterparty_name: t.counterparty?.name ?? null,
    counterparty_color: t.counterparty?.avatarColor ?? null,
    counterparty_external: t.counterparty?.isExternal ?? false,
    description: t.description ?? null,
    merchant_name: t.merchantName ?? null,
    peso_amount: t.pesoAmount ?? null,
    fx_rate: t.fxRate ?? null,
    created_at: new Date(t.createdAt).toISOString(),
  }));
  const { error } = await supabase.from('transactions').insert(seeds);
  if (error) throw error;
}

export async function sendMoney(args: {
  toName: string;
  toAvatarSeed: string;
  isExternal: boolean;
  amount: number;
  note?: string;
  toUserId?: string;
}): Promise<Transaction> {
  const amount = Math.abs(args.amount);

  if (!args.isExternal && args.toUserId) {
    // Atomic two-leg internal transfer
    const { data: txId, error } = await supabase.rpc('send_internal', {
      p_to_user_id: args.toUserId,
      p_amount: amount,
      p_note: args.note ?? null,
    });
    if (error) throw error;
    const { data: row, error: e2 } = await supabase
      .from('transactions').select('*').eq('id', txId).single();
    if (e2) throw e2;
    return rowToTx(row);
  }

  // External send: insert tx row then atomic balance bump
  const { data: row, error } = await supabase
    .from('transactions')
    .insert({
      user_id: await currentUserIdOrThrow(),
      type: 'send',
      amount_usd: -amount,
      status: 'completed',
      counterparty_name: args.toName,
      counterparty_color: args.toAvatarSeed,
      counterparty_external: true,
      description: args.note ?? null,
    })
    .select().single();
  if (error) throw error;

  const { error: bumpErr } = await supabase.rpc('bump_balance', { p_delta: -amount });
  if (bumpErr) throw bumpErr;

  return rowToTx(row);
}

export async function simulateReceive(
  fromName: string,
  amount: number,
  description = 'USD wire',
): Promise<Transaction> {
  const userId = await currentUserIdOrThrow();
  const abs = Math.abs(amount);
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: userId,
      type: 'receive',
      amount_usd: abs,
      status: 'completed',
      counterparty_name: fromName,
      counterparty_color: fromName,
      counterparty_external: true,
      description,
    })
    .select().single();
  if (error) throw error;

  const { error: bumpErr } = await supabase.rpc('bump_balance', { p_delta: abs });
  if (bumpErr) throw bumpErr;

  return rowToTx(data);
}

// Back-compat alias used by Home dev menu.
export const receiveMoney = simulateReceive;

export async function simulateCardSpend(
  merchantName: string,
  pesoAmount: number,
): Promise<Transaction> {
  const userId = await currentUserIdOrThrow();
  const usd = Number((pesoAmount / FX_RATE_USD_ARS).toFixed(2));
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: userId,
      type: 'card_spend',
      amount_usd: -usd,
      status: 'completed',
      merchant_name: merchantName,
      peso_amount: pesoAmount,
      fx_rate: FX_RATE_USD_ARS,
    })
    .select().single();
  if (error) throw error;

  const { error: bumpErr } = await supabase.rpc('bump_balance', { p_delta: -usd });
  if (bumpErr) throw bumpErr;

  return rowToTx(data);
}

// ─── Pure: yield accrual (unchanged) ───────────────────────────────────────

export function accrueYield(args: {
  balance: number; apy: number; lastAccrualAt: number; now?: number;
}): { newBalance: number; gained: number; nextAccrualAt: number } {
  const now = args.now ?? Date.now();
  const elapsedMs = Math.max(0, now - args.lastAccrualAt);
  const yearMs = 365 * 24 * 60 * 60 * 1000;
  const gained = args.balance * args.apy * (elapsedMs / yearMs);
  return { newBalance: args.balance + gained, gained, nextAccrualAt: now };
}

// ─── helpers ───────────────────────────────────────────────────────────────

async function currentUserIdOrThrow(): Promise<string> {
  if (!getDevAuthId()) throw new Error('No active user (devAuthId not set)');
  const { data, error } = await supabase.from('users').select('id').maybeSingle();
  if (error) throw error;
  if (!data?.id) throw new Error('User row not found for current auth_id');
  return data.id;
}
