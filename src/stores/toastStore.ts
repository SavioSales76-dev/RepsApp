import { create } from 'zustand';

type Toast = {
  /** Muda a cada aviso: reinicia o tempo e a animação mesmo com o mesmo texto. */
  id: number;
  message: string;
  onUndo?: () => void;
};

type State = {
  toast: Toast | null;
  show: (message: string, onUndo?: () => void) => void;
  hide: () => void;
};

let nextId = 1;

/** Aviso curto na base da tela, com "Desfazer" opcional (estado efêmero de UI). */
export const useToast = create<State>((set) => ({
  toast: null,
  show: (message, onUndo) => set({ toast: { id: nextId++, message, onUndo } }),
  hide: () => set({ toast: null }),
}));

/** Atalho fora de componentes. */
export const showToast = (message: string, onUndo?: () => void) => useToast.getState().show(message, onUndo);
