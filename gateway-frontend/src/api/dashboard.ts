import { apiClient } from './client';

export const dashboardApi = {
  getMetrics: async () => {
    const res = await apiClient.get('/dashboard/metrics');
    return res.data;
  }
};
