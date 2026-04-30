import { create } from 'zustand';
import { User, UserRole } from '@/types';
import * as Keychain from 'react-native-keychain';
import { apiClient } from '@/services/api/client';

interface AuthStore {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  loadStoredAuth: () => Promise<void>;
  hasRole: (roles: UserRole[]) => boolean;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,

  login: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const res = await apiClient.post('/auth/login', { email, password });
      const { user, token } = res.data;

      // Simpan token ke Keychain (aman)
      await Keychain.setGenericPassword('rapidpos_token', token);

      set({ user, token, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (_) {
      // ignore jika offline
    }
    await Keychain.resetGenericPassword();
    set({ user: null, token: null, isAuthenticated: false });
  },

  loadStoredAuth: async () => {
    set({ isLoading: true });
    try {
      const credentials = await Keychain.getGenericPassword();
      if (credentials && credentials.password) {
        const token = credentials.password;
        apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const res = await apiClient.get('/auth/me');
        set({ user: res.data, token, isAuthenticated: true });
      }
    } catch (_) {
      // Token expired atau tidak valid
      await Keychain.resetGenericPassword();
    } finally {
      set({ isLoading: false });
    }
  },

  hasRole: (roles: UserRole[]) => {
    const { user } = get();
    if (!user) return false;
    return roles.includes(user.role);
  },
}));
