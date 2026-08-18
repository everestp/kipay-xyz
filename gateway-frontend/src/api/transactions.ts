import { apiClient } from './client';

export const transactionsApi = {
  listInvoices: async () => {
    const res = await apiClient.get('/transactions/invoices');
    return res.data;
  },
  listInvoicesByPaymentLinkId: async (paymentLinkId: string) => {
    const res = await apiClient.get(`/transaction/invoices/${paymentLinkId}`);
    return res.data;
  },
  listSettledTransactions: async () => {
    const res = await apiClient.get('/transactions/settled');
    return res.data;
  }
};
