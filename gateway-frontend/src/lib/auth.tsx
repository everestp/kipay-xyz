import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import { authApi } from '@/api/auth';

export interface User {
  merchantId: string;
  businessName: string;
  email: string;
  status: string;

  solanaWallet?: string | null;
  polygonWallet?: string | null;
  ethereumWallet?: string | null;

  kycSubmittedAt?: string | null;
  verifiedAt?: string | null;

  totalEarningsUsd?: string;
  createdAt?: string;
}

/**
 * Backend /auth/me response data
 */
interface CurrentUserResponse {
  id: string;
  business_name: string;
  email: string;
  status: string;

  solana_wallet?: string | null;
  polygon_wallet?: string | null;
  ethereum_wallet?: string | null;

  kyc_submitted_at?: string | null;
  verified_at?: string | null;

  total_earnings_usd?: string;
  created_at?: string;
}

/**
 * Normalize backend response into frontend User.
 */
function normalizeUser(
  data: CurrentUserResponse,
): User {
  return {
    merchantId: data.id,
    businessName: data.business_name,
    email: data.email,
    status: data.status,

    solanaWallet:
      data.solana_wallet ?? null,

    polygonWallet:
      data.polygon_wallet ?? null,

    ethereumWallet:
      data.ethereum_wallet ?? null,

    kycSubmittedAt:
      data.kyc_submitted_at ?? null,

    verifiedAt:
      data.verified_at ?? null,

    totalEarningsUsd:
      data.total_earnings_usd ?? '',

    createdAt:
      data.created_at,
  };
}

interface AuthContextValue {
  user: User | null;

  isAuthenticated: boolean;

  isLoading: boolean;

  login: (
    userData: CurrentUserResponse,
  ) => void;

  signup: (
    userData: CurrentUserResponse,
  ) => void;

  refreshUser: () => Promise<void>;

  logout: () => Promise<void>;
}

const AuthContext =
  createContext<AuthContextValue | undefined>(
    undefined,
  );

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] =
    useState<User | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  /**
   * Set authenticated user in React state.
   *
   * NO localStorage.
   * Authentication is handled entirely
   * by the backend HttpOnly cookie.
   */
  const setAuthenticatedUser = (
    backendUser: CurrentUserResponse,
  ) => {
    const normalizedUser =
      normalizeUser(backendUser);

    setUser(normalizedUser);
  };

  /**
   * Fetch currently authenticated user.
   *
   * Browser automatically sends the
   * HttpOnly authentication cookie.
   */
  const refreshUser = async () => {
    try {
      const response =
        await authApi.getCurrentUser();

      /**
       * Expected backend response:
       *
       * {
       *   success: true,
       *   message: "...",
       *   data: {
       *      id: "...",
       *      business_name: "...",
       *      ...
       *   }
       * }
       */
      const currentUser =
        response?.data as
        | CurrentUserResponse
        | undefined;

      if (!currentUser) {
        throw new Error(
          'Current user data is missing',
        );
      }

      setAuthenticatedUser(
        currentUser,
      );
    } catch (error) {
      console.log(
        'No authenticated session.',
        error,
      );

      /**
       * Cookie is invalid/expired/missing.
       */
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Check session when application starts.
   */
  useEffect(() => {
    refreshUser();
  }, []);

  /**
   * Login.
   *
   * Backend login endpoint should set
   * the HttpOnly cookie.
   *
   * We only keep the user in React state.
   */
  const login = (
    userData: CurrentUserResponse,
  ) => {
    setAuthenticatedUser(userData);
  };

  /**
   * Signup.
   *
   * Backend should set the HttpOnly cookie.
   */
  const signup = (
    userData: CurrentUserResponse,
  ) => {
    setAuthenticatedUser(userData);
  };

  /**
   * Logout.
   *
   * Backend clears the HttpOnly cookie.
   */
  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error(
        'Logout error:',
        error,
      );
    } finally {
      /**
       * Clear React state only.
       *
       * Backend is responsible for
       * clearing the HttpOnly cookie.
       */
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated:
          !!user,
        isLoading,

        login,
        signup,

        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context =
    useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within AuthProvider',
    );
  }

  return context;
}
