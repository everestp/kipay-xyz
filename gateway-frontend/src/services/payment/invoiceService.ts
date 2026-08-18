import { invoicesApi } from '@/api/invoice';

import type {
  LinkInvoice,
  SupportedCurrency,
  SupportedNetwork,
} from '@/types/payment';

interface CreateInvoiceParams {
  paymentLinkId: string;
  amountUsd: number;
  currency: SupportedCurrency;
  network: SupportedNetwork;
}

export async function generateInvoice(
  params: CreateInvoiceParams
): Promise<LinkInvoice> {
  const response =
    await invoicesApi.createLinkInvoice({
      payment_link_id:
        params.paymentLinkId,

      amount_usd:
        params.amountUsd,

      currency:
        params.currency,

      network:
        params.network,
    });

  if (
    !response?.success ||
    !response?.data
  ) {
    throw new Error(
      response?.message ||
      'Failed to generate invoice.'
    );
  }

  return response.data as LinkInvoice;
}
