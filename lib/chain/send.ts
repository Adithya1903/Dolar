import { createWalletClient, custom, encodeFunctionData } from 'viem';
import { baseSepolia } from 'viem/chains';
import { ERC20_TRANSFER_ABI, USDC_ADDRESS, toUsdcUnits } from './usdc';

/**
 * Sends USDC on Base Sepolia using a Privy embedded-wallet EIP-1193 provider.
 * Returns the submitted transaction hash. Confirmation must be awaited
 * separately (see publicClient.waitForTransactionReceipt).
 *
 * `privyWalletProvider` comes from `await wallets[0].getProvider()` where
 * `wallets` is from `useEmbeddedEthereumWallet()`.
 */
export async function sendUsdc(opts: {
  privyWalletProvider: any;
  fromAddress: `0x${string}`;
  toAddress: `0x${string}`;
  amountHuman: number;
}): Promise<`0x${string}`> {
  const { privyWalletProvider, fromAddress, toAddress, amountHuman } = opts;

  const walletClient = createWalletClient({
    account: fromAddress,
    chain: baseSepolia,
    transport: custom(privyWalletProvider),
  });

  const data = encodeFunctionData({
    abi: ERC20_TRANSFER_ABI,
    functionName: 'transfer',
    args: [toAddress, toUsdcUnits(amountHuman)],
  });

  const hash = await walletClient.sendTransaction({
    to: USDC_ADDRESS,
    data,
  });

  return hash;
}
