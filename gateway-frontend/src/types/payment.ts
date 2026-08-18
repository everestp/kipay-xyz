export type InvoiceStatus =
  | 'PENDING'
  | 'DETECTED'
  | 'CONFIRMED'
  | 'EXPIRED'
  | 'FAILED';

export type SupportedCurrency =
  | 'USDT'
  | 'USDC'
  | 'POL'
  | 'ETH'
  | 'SOL';

export type SupportedNetwork =
  | 'polygon'
  | 'solana'
  | 'ethereum';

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

export interface PaymentResult {
  txHash: string;
  senderAddress: string;
  receiverAddress: string;
  blockNumber: number;
  network: SupportedNetwork;
}
