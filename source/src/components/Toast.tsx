import { create } from 'zustand';

interface ToastState {
  msg: string | null;
  key: number;
  show: (msg: string) => void;
}
let timer: ReturnType<typeof setTimeout> | undefined;
export const useToast = create<ToastState>((set) => ({
  msg: null,
  key: 0,
  show: (msg) => {
    clearTimeout(timer);
    set((s) => ({ msg, key: s.key + 1 }));
    timer = setTimeout(() => set({ msg: null }), 2600);
  },
}));
export const toast = (msg: string) => useToast.getState().show(msg);

export function Toaster() {
  const { msg, key } = useToast();
  if (!msg) return null;
  return (
    <div key={key} className="pointer-events-none fixed inset-x-0 bottom-6 z-[100] flex justify-center px-4">
      <div className="animate-[toast_.25s_ease-out] rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xl">{msg}</div>
      <style>{`@keyframes toast{from{opacity:0;transform:translateY(10px)}}`}</style>
    </div>
  );
}
