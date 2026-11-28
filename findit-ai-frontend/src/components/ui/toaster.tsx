'use client';
import { create } from 'zustand';
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from './toast';

export type ToastVariant = 'default' | 'destructive' | 'success';
export interface ToastInput {
  id?: string;
  title?: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}
export interface ToastEntry extends Required<Omit<ToastInput, 'duration'>> {
  duration: number;
  open: boolean;
}

interface ToastStore {
  items: ToastEntry[];
  push: (t: ToastInput) => string;
  dismiss: (id: string) => void;
}

const idGen = () => Math.random().toString(36).slice(2, 10);

export const useToastStore = create<ToastStore>((set) => ({
  items: [],
  push: (t) => {
    const id = t.id ?? idGen();
    const entry: ToastEntry = {
      id,
      title: t.title ?? '',
      description: t.description ?? '',
      variant: t.variant ?? 'default',
      duration: t.duration ?? 5000,
      open: true,
    };
    set((s) => ({ items: [entry, ...s.items].slice(0, 5) }));
    return id;
  },
  dismiss: (id) =>
    set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, open: false } : i)) })),
}));

export function toast(t: ToastInput): string {
  return useToastStore.getState().push(t);
}

export function Toaster() {
  const items = useToastStore((s) => s.items);
  const dismiss = useToastStore((s) => s.dismiss);
  return (
    <ToastProvider swipeDirection="right">
      {items.map((t) => (
        <Toast
          key={t.id}
          open={t.open}
          duration={t.duration}
          variant={t.variant}
          onOpenChange={(open) => !open && dismiss(t.id)}
        >
          <div className="grid gap-1">
            {t.title ? <ToastTitle>{t.title}</ToastTitle> : null}
            {t.description ? <ToastDescription>{t.description}</ToastDescription> : null}
          </div>
          <ToastClose />
        </Toast>
      ))}
      <ToastViewport />
    </ToastProvider>
  );
}
