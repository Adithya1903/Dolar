import {
  createPublicClient,
  http,
  parseUnits,
  formatUnits,
  type AbiEvent,
} from 'viem';
import { baseSepolia } from 'viem/chains';

const RAW_RPC = process.env.EXPO_PUBLIC_BASE_SEPOLIA_RPC ?? '';
const USDC_ENV = (process.env.EXPO_PUBLIC_USDC_CONTRACT_ADDRESS ??
  '0x036CbD53842c5426634e7929541eC2318f3dCF7e') as `0x${string}`;

// If the env var is missing or still contains a `<placeholder>`, fall back to
// the public Base Sepolia RPC. Public RPCs rate-limit event-log queries, so
// you'll want a real Alchemy/QuickNode URL before doing serious polling.
const RPC_URL =
  RAW_RPC && !RAW_RPC.includes('<') ? RAW_RPC : undefined;

if (!RPC_URL) {
  console.warn(
    '[chain/usdc] No valid EXPO_PUBLIC_BASE_SEPOLIA_RPC set — using viem default public RPC. Replace with Alchemy URL before testing receive polling.',
  );
}

export const USDC_ADDRESS = USDC_ENV;
export const USDC_DECIMALS = 6;

export const publicClient = createPublicClient({
  chain: baseSepolia,
  transport: RPC_URL ? http(RPC_URL) : http(),
});

const ERC20_ABI = [
  {
    type: 'function',
    name: 'balanceOf',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'transfer',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    type: 'event',
    name: 'Transfer',
    inputs: [
      { indexed: true, name: 'from', type: 'address' },
      { indexed: true, name: 'to', type: 'address' },
      { indexed: false, name: 'value', type: 'uint256' },
    ],
  },
] as const;

export const ERC20_TRANSFER_ABI = ERC20_ABI;

const TRANSFER_EVENT = ERC20_ABI.find(
  (x) => x.type === 'event' && x.name === 'Transfer',
) as unknown as AbiEvent;

export async function getUsdcBalance(
  address: `0x${string}`,
): Promise<number> {
  const raw = await publicClient.readContract({
    address: USDC_ADDRESS,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: [address],
  });
  return Number(formatUnits(raw, USDC_DECIMALS));
}

export function toUsdcUnits(humanAmount: number): bigint {
  return parseUnits(humanAmount.toFixed(USDC_DECIMALS), USDC_DECIMALS);
}

/**
 * Fetch USDC Transfer events involving `address` in [fromBlock, latest].
 * Two log queries (incoming + outgoing) merged + sorted newest-first, capped
 * at `limit`. Caller is responsible for picking a sensible `fromBlock`.
 */
export async function getRecentTransfers(
  address: `0x${string}`,
  fromBlock: bigint,
  limit = 50,
) {
  const [incoming, outgoing] = await Promise.all([
    publicClient.getLogs({
      address: USDC_ADDRESS,
      event: TRANSFER_EVENT,
      args: { to: address },
      fromBlock,
      toBlock: 'latest',
    }),
    publicClient.getLogs({
      address: USDC_ADDRESS,
      event: TRANSFER_EVENT,
      args: { from: address },
      fromBlock,
      toBlock: 'latest',
    }),
  ]);
  return [...incoming, ...outgoing]
    .sort((a, b) => Number(b.blockNumber - a.blockNumber))
    .slice(0, limit);
}
