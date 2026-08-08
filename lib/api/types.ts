export interface User {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatarColor: string;
  country: 'AR';
  createdAt: number;
}

export interface VirtualBank {
  routingNumber: string;
  accountNumber: string;
  bankName: string;
}

export interface Wallet {
  userId: string;
  balanceUsdc: number;
  yieldEnabled: boolean;
  apy: number;
  lastYieldAccrualAt: number;
  usdcAddress: string;
  virtualBank: VirtualBank;
}

export type TransactionType = 'receive' | 'send' | 'card_spend' | 'yield' | 'topup';
export type TransactionStatus = 'pending' | 'completed' | 'failed';

export interface Counterparty {
  name: string;
  avatarColor: string;
  isExternal: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amountUsd: number;
  status: TransactionStatus;
  counterparty?: Counterparty;
  description?: string;
  merchantName?: string;
  pesoAmount?: number;
  fxRate?: number;
  createdAt: number;
}

export interface Card {
  userId: string;
  last4: string;
  expMonth: number;
  expYear: number;
  network: 'visa';
  status: 'active' | 'frozen';
  monthlySpendUsd: number;
}

export interface DolarContact {
  username: string;
  displayName: string;
  avatarColor: string;
}
