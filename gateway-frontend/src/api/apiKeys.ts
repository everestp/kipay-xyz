import { apiClient } from './client';

export const apiKeysApi = {
  getApiKeys: async () => {
    const res = await apiClient.get('/api-keys');
    return res.data;
  },

  createApiKey: async (data: { name: string }) => {
    const res = await apiClient.post('/api-keys', data);
    return res.data;
  },

  deleteApiKey: async (id: string) => {
    const res = await apiClient.delete(`/api-keys/${id}`);
    return res.data;
  },
};
