import { apiClient } from './client';

export const adminApi = {
  listMerchants: async () => {
    const res = await apiClient.get('/admin/merchants');
    return res.data;
  },
  updateMerchantStatus: async (merchantId: string, status: string) => {
    const res = await apiClient.put(`/admin/merchants/${merchantId}/status`, { status });
    return res.data;
  }
};
