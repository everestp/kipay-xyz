import { apiClient } from './client';

export interface RegisterPayload {
  email: string;
  password: string;
  business_name: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export const authApi = {
  register: async (data: RegisterPayload) => {
    const res = await apiClient.post('/auth/register', data);
    return res.data;
  },

  login: async (credentials: LoginPayload) => {
    const res = await apiClient.post('/auth/login', credentials);
    // HttpOnly cookie is automatically stored by the browser!
    return res.data;
  },

  logout: async () => {
    // Triggers backend to invalidate/clear the auth_token HttpOnly cookie
    const res = await apiClient.post('/auth/logout');
    return res.data;
  },

  // Fetches the authenticated user profile using the HttpOnly cookie session
  getCurrentUser: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },
};
