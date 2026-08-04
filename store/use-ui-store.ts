"use client";

import { create } from "zustand";

type UiState = {
  sidebarOpen: boolean;
  setSidebarOpen: (value: boolean) => void;
  mealModalOpen: boolean;
  setMealModalOpen: (value: boolean) => void;
  activeMealId: string | null;
  setActiveMealId: (value: string | null) => void;
};

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: false,
  setSidebarOpen: (value) => set({ sidebarOpen: value }),
  mealModalOpen: false,
  setMealModalOpen: (value) => set({ mealModalOpen: value }),
  activeMealId: null,
  setActiveMealId: (value) => set({ activeMealId: value }),
}));
