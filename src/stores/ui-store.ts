import { create } from 'zustand';

export type ThemeMode = 'light' | 'dark';
type TableMode = 'paginated' | 'load_more';
export type SortColumn = 'name' | 'phone' | 'car' | 'visits';
export type SortDirection = 'asc' | 'desc';
type ModalView = 'create' | 'view' | 'edit' | 'confirm_delete';

const THEME_STORAGE_KEY = 'car-service-crm-ui:theme';

function detectSystemTheme(): ThemeMode {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage read errors.
  }
  return detectSystemTheme();
}

export function applyThemeToDocument(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

interface UiState {
  theme: ThemeMode;
  tableMode: TableMode;
  page: number;
  pageSize: number;
  loadedCount: number;
  searchQuery: string;
  onlyWithCar: boolean;
  sortBy: SortColumn | null;
  sortDir: SortDirection | null;

  modalOpen: boolean;
  modalView: ModalView;
  activeClientId: string | null;

  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setTableMode: (mode: TableMode) => void;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  loadMoreRows: (step?: number) => void;
  setSearchQuery: (query: string) => void;
  setOnlyWithCar: (only: boolean) => void;
  toggleSort: (column: SortColumn) => void;

  openCreateModal: () => void;
  openClientModal: (clientId: string, view?: 'view' | 'edit') => void;
  switchModalView: (view: ModalView, clientId?: string | null) => void;
  closeModal: () => void;
}

export const useUiStore = create<UiState>()((set, get) => ({
  theme: getInitialTheme(),
  tableMode: 'paginated',
  page: 1,
  pageSize: 5,
  loadedCount: 8,
  searchQuery: '',
  onlyWithCar: false,
  sortBy: null,
  sortDir: null,

  modalOpen: false,
  modalView: 'create',
  activeClientId: null,

  setTheme: (theme) => {
    applyThemeToDocument(theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors.
    }
    set({ theme });
  },
  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },
  setTableMode: (tableMode) => set({ tableMode, page: 1, loadedCount: 8 }),
  setPage: (page) => set({ page: Math.max(1, page) }),
  setPageSize: (pageSize) => set({ pageSize, page: 1 }),
  loadMoreRows: (step = 8) =>
    set((state) => ({
      loadedCount: state.loadedCount + step,
    })),
  setSearchQuery: (searchQuery) =>
    set({
      searchQuery,
      page: 1,
      loadedCount: 8,
    }),
  setOnlyWithCar: (onlyWithCar) =>
    set({
      onlyWithCar,
      page: 1,
      loadedCount: 8,
    }),
  toggleSort: (column) =>
    set((state) => {
      if (state.sortBy !== column) {
        return { sortBy: column, sortDir: 'asc', page: 1 };
      }
      if (state.sortDir === 'asc') {
        return { sortBy: column, sortDir: 'desc', page: 1 };
      }
      return { sortBy: null, sortDir: null, page: 1 };
    }),

  openCreateModal: () =>
    set({
      modalOpen: true,
      modalView: 'create',
      activeClientId: null,
    }),
  openClientModal: (clientId, view = 'view') =>
    set({
      modalOpen: true,
      modalView: view,
      activeClientId: clientId,
    }),
  switchModalView: (modalView, clientId) =>
    set((state) => ({
      modalOpen: true,
      modalView,
      activeClientId: clientId === undefined ? state.activeClientId : clientId,
    })),
  closeModal: () =>
    set({
      modalOpen: false,
    }),
}));

export function subscribeSystemTheme(): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mql = window.matchMedia('(prefers-color-scheme: dark)');
  const handler = (event: MediaQueryListEvent) => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return;
    } catch {
      // Ignore storage read errors.
    }
    const next: ThemeMode = event.matches ? 'dark' : 'light';
    applyThemeToDocument(next);
    useUiStore.setState({ theme: next });
  };
  mql.addEventListener('change', handler);
  return () => mql.removeEventListener('change', handler);
}
