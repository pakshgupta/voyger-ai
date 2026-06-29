import { create } from "zustand";

interface NotificationState {
  unreadCount: number;

  drawerOpen: boolean;

  setUnreadCount: (count: number) => void;

  increment: () => void;

  decrement: () => void;

  openDrawer: () => void;

  closeDrawer: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  unreadCount: 0,

  drawerOpen: false,

  setUnreadCount: (count) =>
    set({
      unreadCount: count,
    }),

  increment: () =>
    set((state) => ({
      unreadCount: state.unreadCount + 1,
    })),

  decrement: () =>
    set((state) => ({
      unreadCount: Math.max(0, state.unreadCount - 1),
    })),

  openDrawer: () =>
    set({
      drawerOpen: true,
    }),

  closeDrawer: () =>
    set({
      drawerOpen: false,
    }),
}));
