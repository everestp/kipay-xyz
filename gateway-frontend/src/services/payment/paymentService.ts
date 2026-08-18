import { payWithPhantom } from './solana';
import { payWithMetaMask } from './evm';

import type {
  LinkInvoice,
  PaymentResult,
} from '@/types/payment';

export async function executePayment(
  invoice: LinkInvoice,
): Promise<PaymentResult> {
  switch (invoice.network) {
    case 'solana':
      return payWithPhantom(invoice);

    case 'ethereum':
    case 'polygon':
      return payWithMetaMask(invoice);

    default:
      throw new Error(
        `Unsupported network: ${invoice.network}`
      );
  }
}
