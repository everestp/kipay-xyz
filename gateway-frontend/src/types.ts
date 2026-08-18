export type InvoiceStatus = 'PENDING' | 'DETECTED' | 'CONFIRMED' | 'EXPIRED' | 'FAILED';
export type SupportedCurrency = 'USDT' | 'USDC' | 'POL' | 'ETH'|'SOL';
export type SupportedNetwork = 'polygon' | 'solana' | 'ethereum';

export interface Merchant {
  id: string;
  business_name: string;
  email: string;
  created_at: string;
}

export interface MerchantWallet {
  id: string;
  merchant_id: string;
  currency: SupportedCurrency;
  network: SupportedNetwork;
  wallet_address: string;
  is_active: boolean;
}

export interface ApiKey {
  id: string;
  merchant_id: string;
  name: string;
  key_prefix: string;
  secret_key: string;
  is_active: boolean;
  created_at: string;
}


export interface LinkInvoice {
  id: string;
  merchant_id: string;
  amount_usd: number;
  currency: SupportedCurrency;
  network: SupportedNetwork;
  amount_crypto: number;
  status: InvoiceStatus;
  deposit_address: string;
  qr_code_data: string;
  expires_at: string;
  created_at: string;
  paymentlink_id: string;
}

export interface Transaction {
  id: string;
  invoice_id: string;
  tx_hash: string;
  amount_received: number;
  network: SupportedNetwork;
  confirmed_at: string;
}

export interface DashboardMetrics {
  totalVolumeUSD: number;
  successfulPaymentsCount: number;
  pendingInvoicesCount: number;
  successRate: number;
}

export interface CryptoPayOptions {
  key: string;
  invoiceId: string;
  onSuccess: (response: CheckoutSuccessResponse) => void;
  onDismiss: () => void;
  onError?: (error: { code: string; message: string }) => void;
}

export interface CheckoutSuccessResponse {
  invoiceId: string;
  txHash: string;
  amountPaid: number;
  currency: SupportedCurrency;
  status: 'CONFIRMED';
}
