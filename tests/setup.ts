process.env.SUPABASE_URL = "";
process.env.VITE_SUPABASE_URL = "";
// Global Test Setup & Browser Mocks for Bun Test Runner
const mockStore = new Map<string, string>();

export const mockLocalStorage = {
  getItem: (key: string) => mockStore.get(key) ?? null,
  setItem: (key: string, val: string) => mockStore.set(key, String(val)),
  removeItem: (key: string) => mockStore.delete(key),
  clear: () => mockStore.clear(),
  get length() {
    return mockStore.size;
  },
  key: (index: number) => Array.from(mockStore.keys())[index] ?? null,
};

globalThis.localStorage = mockLocalStorage as any;

if (typeof globalThis.window === "undefined") {
  globalThis.window = {
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
    localStorage: mockLocalStorage,
  } as any;
}

if (typeof globalThis.CustomEvent === "undefined") {
  globalThis.CustomEvent = class CustomEvent {
    type: string;
    detail: any;
    constructor(type: string, params?: { detail?: any }) {
      this.type = type;
      this.detail = params?.detail;
    }
  } as any;
}

export function resetTestStorage() {
  mockStore.clear();
}
