import { apiClient } from './client';

export interface CreateWalletRequest {
  currency: string;
  network: string;
  wallet_address: string;
}

export interface UpdateWalletRequest {
  currency?: string;
  network?: string;
  wallet_address?: string;
  is_active?: boolean;
}

export interface WalletResponse {
  id: number;
  merchant_id: string;
  currency: string;
  network: string;
  wallet_address: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const walletApi = {
  create: async (
    data: CreateWalletRequest
  ): Promise<WalletResponse> => {
    const res = await apiClient.post<
      ApiResponse<WalletResponse>
    >('/wallets', data);

    return res.data.data;
  },

  list: async (): Promise<WalletResponse[]> => {
    const res = await apiClient.get<
      ApiResponse<WalletResponse[]>
    >('/wallets');

    return res.data.data || [];
  },

  getById: async (
    id: number
  ): Promise<WalletResponse> => {
    const res = await apiClient.get<
      ApiResponse<WalletResponse>
    >(`/wallets/${id}`);

    return res.data.data;
  },

  update: async (
    id: number,
    data: UpdateWalletRequest
  ): Promise<WalletResponse> => {
    const res = await apiClient.put<
      ApiResponse<WalletResponse>
    >(`/wallets/${id}`, data);

    return res.data.data;
  },

  delete: async (
    id: number
  ): Promise<void> => {
    await apiClient.delete(`/wallets/${id}`);
  },
};
