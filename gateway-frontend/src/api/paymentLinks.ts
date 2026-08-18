import { apiClient } from './client';

export const paymentLinksApi = {
  createPaymentLink: async (data: {
    title: string;
    description: string;
    image_url: string;
    pricing_type: string; // 'FIXED' or 'CUSTOM'
    amount_usd: number;
    min_amount_usd: number;
    primary_currency: string;
    supported_currencies: string[];
    supported_networks: string[];
    success_message: string;
    redirect_url: string;
    continue_button_text: string;
    color: string;
  }) => {
    const res = await apiClient.post('/payment-links', data);
    return res.data;
  },
  getAllPaymentLink: async () => {
    const res = await apiClient.get('/payment-links');
    return res.data;
  },
   getPaymentLinkById: async (linkId :string) => {
    const res = await apiClient.get(`/payment-links/${linkId}`);
    return res.data;
  },



  getAllInvoiceByPaymentLink: async (paymentLinkID :string) => {
    const res = await apiClient.get(`/transaction/invoices/${paymentLinkID}`);
    return res.data;
  },
   updatePaymentLink: async (paymentLinkID :string, data :any) => {
    const res = await apiClient.put(`/transaction/invoices/${paymentLinkID}`,data);
    return res.data;
   },
    verifyLinkInvoicePayment: async (data :any) => {
    const res = await apiClient.post(`/internal/link/settlement`,data);
    return res.data;
  },
       verifyAPIInvoicePayment: async (data :any) => {
    const res = await apiClient.post(`/internal/api/settlement`,data);
    return res.data;
  }
};
