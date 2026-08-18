// --- Auth DTOs ---
export interface RegisterMerchantRequest {
  business_name: string;
  email: string;
  password: string;
}

export interface LoginMerchantRequest {
  email: string;
  password: string;
}

export interface MerchantAuthResponse {
  token: string;
  merchant_id: string;
  business_name: string;
  email: string;
  status: string;
}

// --- Payment Link DTOs ---
export interface CreatePaymentLinkRequest {
  title: string;
  description?: string;
  image_url?: string;
  pricing_type: 'FIXED' | 'CUSTOM';
  amount_usd?: number;
  min_amount_usd?: number;
  supported_currencies: string[];
  supported_networks: string[];
  success_message?: string;
  redirect_url?: string;
  continue_button_text?: string;
  color?: string;
}

export interface PaymentLinkResponse {
  id: string;
  merchant_id: string;
  title: string;
  description: string;
  image_url: string;
  pricing_type: string;
  amount_usd: number;
  min_amount_usd: number;
  supported_currencies: string[];
  supported_networks: string[];
  success_message: string;
  redirect_url: string;
  continue_button_text: string;
  color: string;
  is_active: boolean;
  created_at: string;
}

// --- Invoice & Transaction DTOs ---
export interface InvoiceHistoryItem {
  id: string;
  amount_usd: number;
  currency: string;
  network: string;
  amount_crypto: number;
  status: 'PENDING' | 'CONFIRMED' | 'EXPIRED' | 'FAILED';
  deposit_address: string;
  created_at: string;
  confirmed_at?: string;
}

export interface LinkInvoiceHistoryItem extends InvoiceHistoryItem {
  paymentlink_id: string;
}

export interface TransactionHistoryItem {
  id: string;
  invoice_id: string;
  tx_hash: string;
  network: string;
  amount_crypto: number;
  currency: string;
  status: string;
  block_number: number;
  created_at: string;
}

// --- Payout DTOs ---
export interface CreatePayoutRequest {
  amount_usd: number;
  currency: string;
  destination_address: string;
  network: string;
}

export interface PayoutResponse {
  id: string;
  merchant_id: string;
  amount_usd: number;
  currency: string;
  destination_address: string;
  network: string;
  status: string;
  created_at: string;
}
