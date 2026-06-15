import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User } from '../data/mockData';
import { mockApi, users } from '../data/mockData';

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (username: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  clearError: () => void;
  setUser: (user: User) => void;
  validateToken: () => boolean;
}

const TOKEN_KEY = 'greenland_auth_token';
const USER_KEY = 'greenland_auth_user';

const getStoredToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
      return null;
  }
};

const getStoredUser = (): User | null => {
  try {
    const stored = localStorage.getItem(USER_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: getStoredToken(),
      user: getStoredUser(),
      isAuthenticated: !!getStoredToken(),
      isLoading: false,
      error: null,

      login: async (username: string, password: string) => {
        set({ isLoading: true, error: null });

        try {
          await new Promise(resolve => setTimeout(resolve, 500));

          const result = mockApi.login(username, password);

          if (result) {
            localStorage.setItem(TOKEN_KEY, result.token);
            localStorage.setItem(USER_KEY, JSON.stringify(result.user));

            set({
              token: result.token,
              user: result.user,
              isAuthenticated: true,
              isLoading: false,
            });
            return { success: true };
          }

          const existingUser = users.find(u => u.username === username);
          let message = existingUser ? '密码错误，请重试' : '用户不存在';
          set({ error: message, isLoading: false });
          return { success: false, message };
        } catch (err) {
          const message = err instanceof Error ? err.message : '登录失败，请稍后重试';
          set({ error: message, isLoading: false });
          return { success: false, message };
        }
      },

      logout: () => {
        try {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
        } catch {
        }
        set({
          token: null,
          user: null,
          isAuthenticated: false,
          error: null,
        });
      },

      clearError: () => set({ error: null }),

      setUser: (user: User) => {
        try {
          localStorage.setItem(USER_KEY, JSON.stringify(user));
        } catch {
        }
        set({ user });
      },

      validateToken: () => {
        const { token, user } = get();
        if (!token || !user) return false;

        if (token.startsWith('mock-token-')) {
          const parts = token.split('-');
          if (parts.length >= 3) {
            const timestamp = parseInt(parts[2], 10);
            if (!isNaN(timestamp)) {
              const tokenAge = Date.now() - timestamp;
              if (tokenAge < 7 * 24 * 60 * 60 * 1000) {
                return true;
              }
            } else {
                return true;
              }
            }
            return true;
        }
        return !!token && !!user;
      },
    }),
    {
      name: 'greenland-auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
