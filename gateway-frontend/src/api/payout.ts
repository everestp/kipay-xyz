import { apiClient } from './client';

export const payoutsApi = {
  createPayout: async (data: { amount: number; address: string; currency: string }) => {
    const res = await apiClient.post('/payouts', data);
    return res.data;
  }
};
