/**
 * Background poller that incrementally pulls USDC Transfer events for the
 * user's wallet and inserts them into Supabase as `transactions` rows.
 *
 * Idempotency:
 *   - We persist the last-seen block number per wallet in AsyncStorage.
 *   - The transactions table has a partial unique index on tx_hash, so
 *     even if we re-process a window of blocks, the second insert errors
 *     out cleanly. We also do an explicit pre-check to avoid the noise.
 *
 * Real production: replace with Alchemy/QuickNode webhook → edge function.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { formatUnits } from 'viem';
import { supabase } from '@/lib/supabase';
import {
  getRecentTransfers,
  publicClient,
  USDC_DECIMALS,
} from './usdc';

const LAST_BLOCK_KEY_PREFIX = '@usdc_last_block_';
// On a fresh install we look back ~1000 blocks (~33min on Base Sepolia).
// Anything older is a "you already had it" balance, not new activity.
const INITIAL_LOOKBACK_BLOCKS = 1000n;

export async function pollIncomingTransfers(opts: {
  walletAddress: `0x${string}`;
  userId: string;
}) {
  const { walletAddress, userId } = opts;
  const key = `${LAST_BLOCK_KEY_PREFIX}${walletAddress.toLowerCase()}`;

  const stored = await AsyncStorage.getItem(key);
  const currentBlock = await publicClient.getBlockNumber();
  const fromBlock = stored
    ? BigInt(stored)
    : currentBlock > INITIAL_LOOKBACK_BLOCKS
      ? currentBlock - INITIAL_LOOKBACK_BLOCKS
      : 0n;

  if (fromBlock >= currentBlock) return;

  const events = await getRecentTransfers(walletAddress, fromBlock, 100);

  for (const evt of events) {
    const txHash = evt.transactionHash;
    if (!txHash) continue;

    const { data: existing } = await supabase
      .from('transactions')
      .select('id')
      .eq('tx_hash', txHash)
      .maybeSingle();

    if (existing) continue;

    // viem widens args to a union when the event is passed via a generic
    // AbiEvent — narrow back to the known shape.
    const args = evt.args as {
      from?: `0x${string}`;
      to?: `0x${string}`;
      value?: bigint;
    };
    const valueRaw = args.value;
    if (valueRaw == null) continue;
    const valueHuman = Number(formatUnits(valueRaw, USDC_DECIMALS));

    const toAddr = (args.to ?? '') as string;
    const fromAddr = (args.from ?? '') as string;
    const isReceive =
      toAddr.toLowerCase() === walletAddress.toLowerCase();
    const counterparty = isReceive ? fromAddr : toAddr;

    const counterpartyName = counterparty
      ? `${counterparty.slice(0, 6)}…${counterparty.slice(-4)}`
      : 'Unknown';

    await supabase.from('transactions').insert({
      user_id: userId,
      type: isReceive ? 'receive' : 'send',
      // Receives = positive credit; sends are stored as positive amount with
      // type='send' to match the existing schema convention. The UI flips the
      // sign based on type. (See lib/api/mockApi.ts mappers.)
      amount_usd: isReceive ? valueHuman : -valueHuman,
      status: 'completed',
      counterparty_name: counterpartyName,
      counterparty_color: '#6B6B6B',
      counterparty_external: true,
      tx_hash: txHash,
    });
  }

  await AsyncStorage.setItem(key, currentBlock.toString());
}
