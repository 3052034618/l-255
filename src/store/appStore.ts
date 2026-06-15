import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type DateRange = {
  start: string;
  end: string;
};

export type NotificationType = 'info' | 'success' | 'warning' | 'error';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  data?: any;
}

export interface FilterState {
  districtIds: number[];
  plantIds: number[];
  dateRange: DateRange | null;
  status: string;
  searchKeyword: string;
}

interface AppState {
  sidebarCollapsed: boolean;
  filters: FilterState;
  notifications: Notification[];
  unreadCount: number;
  currentPageTitle: string;
  theme: 'light' | 'dark' | 'auto';
  isLoading: boolean;

  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;

  setFilters: (updates: Partial<FilterState>) => void;
  resetFilters: () => void;
  setDistrictFilter: (ids: number[]) => void;
  setPlantFilter: (ids: number[]) => void;
  setDateRange: (range: DateRange | null) => void;
  setStatusFilter: (status: string) => void;
  setSearchKeyword: (keyword: string) => void;

  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
  removeNotification: (id: string) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;

  setCurrentPageTitle: (title: string) => void;
  setTheme: (theme: 'light' | 'dark' | 'auto') => void;
  setLoading: (loading: boolean) => void;
}

const getDefaultDateRange = (): DateRange => {
  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate() - 29);
  return {
    start: start.toISOString().split('T')[0],
    end: now.toISOString().split('T')[0],
  };
};

const defaultFilters: FilterState = {
  districtIds: [],
  plantIds: [],
  dateRange: getDefaultDateRange(),
  status: '',
  searchKeyword: '',
};

const generateId = () => `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const calculateUnreadCount = (notifications: Notification[]) =>
  notifications.filter(n => !n.read).length;

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      sidebarCollapsed: false,
      filters: defaultFilters,
      notifications: [],
      unreadCount: 0,
      currentPageTitle: '数据大屏',
      theme: 'light',
      isLoading: false,

      toggleSidebar: () =>
        set(state => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      setSidebarCollapsed: (collapsed) =>
        set({ sidebarCollapsed: collapsed }),

      setFilters: (updates) =>
        set(state => ({
          filters: { ...state.filters, ...updates },
        })),

      resetFilters: () =>
        set({ filters: { ...defaultFilters, dateRange: getDefaultDateRange() } }),

      setDistrictFilter: (ids) =>
        set(state => ({ filters: { ...state.filters, districtIds: ids } })),

      setPlantFilter: (ids) =>
        set(state => ({ filters: { ...state.filters, plantIds: ids } })),

      setDateRange: (range) =>
        set(state => ({ filters: { ...state.filters, dateRange: range } })),

      setStatusFilter: (status) =>
        set(state => ({ filters: { ...state.filters, status } })),

      setSearchKeyword: (keyword) =>
        set(state => ({ filters: { ...state.filters, searchKeyword: keyword } })),

      addNotification: (notification) => {
        const newNotif: Notification = {
          ...notification,
          id: generateId(),
          timestamp: new Date().toISOString(),
          read: false,
        };
        set(state => {
          const notifications = [newNotif, ...state.notifications].slice(0, 100);
          return {
            notifications,
            unreadCount: calculateUnreadCount(notifications),
          };
        });
      },

      removeNotification: (id) =>
        set(state => {
          const notifications = state.notifications.filter(n => n.id !== id);
          return {
            notifications,
            unreadCount: calculateUnreadCount(notifications),
          };
        }),

      markAsRead: (id) =>
        set(state => {
          const notifications = state.notifications.map(n =>
            n.id === id ? { ...n, read: true } : n
          );
          return {
            notifications,
            unreadCount: calculateUnreadCount(notifications),
          };
        }),

      markAllAsRead: () =>
        set(state => {
          const notifications = state.notifications.map(n => ({ ...n, read: true }));
          return {
            notifications,
            unreadCount: 0,
          };
        }),

      clearNotifications: () =>
        set({ notifications: [], unreadCount: 0 }),

      setCurrentPageTitle: (title) =>
        set({ currentPageTitle: title }),

      setTheme: (theme) =>
        set({ theme }),

      setLoading: (loading) =>
        set({ isLoading: loading }),
    }),
    {
      name: 'greenland-app-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        filters: state.filters,
        theme: state.theme,
      }),
    }
  )
);
