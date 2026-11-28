'use client';
import * as React from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/lib/auth-store';
import { PUBLIC_CONFIG } from '@/config/env';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/components/ui/toaster';
import type { Notification } from '@/types/api';

/** Lazily connects to /notifications when a user is authenticated. */
export function NotificationsSocketProvider({ children }: { children: React.ReactNode }) {
  const tokens = useAuthStore((s) => s.tokens);
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const socketRef = React.useRef<Socket | null>(null);

  React.useEffect(() => {
    if (!tokens?.accessToken || !user) return undefined;

    const socket = io(`${PUBLIC_CONFIG.wsUrl}/notifications`, {
      transports: ['websocket'],
      auth: { token: tokens.accessToken },
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1_000,
      reconnectionDelayMax: 10_000,
    });

    socketRef.current = socket;

    socket.on('notification', (n: Notification) => {
      toast({
        variant: n.type === 'STRONG_MATCH' ? 'success' : 'default',
        title: n.title,
        description: n.body,
      });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    });

    socket.on('connect_error', () => {
      // Expected on logout / token rotation; the next useEffect run re-establishes.
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [tokens?.accessToken, user?.id, qc, user]);

  return <>{children}</>;
}
