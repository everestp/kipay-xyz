import { apiClient } from './client';

export const invoicesApi = {
  getPublicPaymentLink: async (linkId: string) => {
    const res = await apiClient.get(
      `/payment-links/${encodeURIComponent(linkId)}`
    );

    return res.data;
  },

  createLinkInvoice: async (data: any) => {
    const res = await apiClient.post(
      '/payment-links/invoices',
      data
    );

    return res.data;
  },

  getInvoiceStatus: async (id: string) => {
    const res = await apiClient.get(
      `/invoices/${encodeURIComponent(id)}/status`
    );

    return res.data;
  },

  createDirectInvoice: async (
    data: any,
    apiKey: string
  ) => {
    const res = await apiClient.post(
      '/invoices',
      data,
      {
        headers: {
          'X-API-Key': apiKey,
        },
      }
    );

    return res.data;
  },

  createLinkInvoiceApiKey: async (
    data: any,
    apiKey: string
  ) => {
    const res = await apiClient.post(
      '/link/invoices',
      data,
      {
        headers: {
          'X-API-Key': apiKey,
        },
      }
    );

    return res.data;
  },

  getAllLinkInvoice: async (
    params?: {
      status?: string;
      limit?: number;
      offset?: number;
    }
  ) => {
    const query = new URLSearchParams();

    if (params?.status) {
      query.append('status', params.status);
    }

    if (params?.limit) {
      query.append(
        'limit',
        String(params.limit)
      );
    }

    if (params?.offset) {
      query.append(
        'offset',
        String(params.offset)
      );
    }

    const qs = query.toString();

    const res = await apiClient.get(
      `/transactions/invoices${
        qs ? `?${qs}` : ''
      }`
    );

    return res.data;
  },

  getAllDirectInvoice: async () => {
    const res = await apiClient.get(
      '/transactions/invoices'
    );

    return res.data;
  },

  // ==========================================
  // GET DIRECT INVOICE
  // ==========================================

  getDirectInvoice: async (
    invoiceId: string
  ) => {

    console.log(
      'getDirectInvoice received:',
      invoiceId
    );

    console.log(
      'getDirectInvoice type:',
      typeof invoiceId
    );

    if (
      !invoiceId ||
      typeof invoiceId !== 'string'
    ) {
      throw new Error(
        `Invalid invoice ID: ${JSON.stringify(invoiceId)}`
      );
    }

    const cleanInvoiceId =
      String(invoiceId).trim();

    console.log(
      'Calling:',
      `external/invoices/${cleanInvoiceId}`
    );

    const res = await apiClient.get(
      `/invoices/direct/${encodeURIComponent(
        cleanInvoiceId
      )}`
    );

    return res.data;
  },
};
