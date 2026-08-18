import { paymentLinksApi } from '@/api/paymentLinks';

import type {
  LinkInvoice,
  PaymentResult,
} from '@/types/payment';

export async function verifyPayment(
  invoice: LinkInvoice,
  payment: PaymentResult,
) {
  const payload = {
    invoice_id: invoice.id,

    tx_hash: payment.txHash,

    network: payment.network,

    amount_paid:
      invoice.amount_crypto,

    currency:
      invoice.currency,

    sender_address:
      payment.senderAddress,

    receiver_address:
      payment.receiverAddress,

    block_number:
      payment.blockNumber,
  };

  const response =
    await paymentLinksApi.verifyPayment(
      payload
    );

  if (!response?.success) {
    throw new Error(
      response?.message ||
      'Payment verification failed.'
    );
  }

  return response;
}

