'use client';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi, type LoginPayload, type RegisterPayload } from '@/features/api/auth';
import { usersApi } from '@/features/api/users';
import { useAuthStore } from '@/lib/auth-store';
import { toast } from '@/components/ui/toaster';

export function useCurrentUser(options: { enabled?: boolean } = {}) {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  return useQuery({
    queryKey: ['users', 'me'],
    queryFn: async () => {
      const fresh = await usersApi.me();
      setUser({
        id: fresh.id,
        email: fresh.email,
        role: fresh.role,
        displayName: fresh.profile?.displayName ?? null,
        collegeId: fresh.profile?.collegeId ?? null,
      });
      return fresh;
    },
    enabled: options.enabled ?? !!user,
    staleTime: 60_000,
  });
}

export function useLogin() {
  const setSession = useAuthStore((s) => s.setSession);
  const router = useRouter();
  return useMutation({
    mutationFn: (p: LoginPayload) => authApi.login(p),
    onSuccess: (data) => {
      setSession(data);
      toast({ title: 'Welcome back', description: data.user.displayName ?? data.user.email });
      router.replace('/dashboard');
    },
    onError: (err: Error) => {
      toast({ variant: 'destructive', title: 'Login failed', description: err.message });
    },
  });
}

export function useRegister() {
  const setSession = useAuthStore((s) => s.setSession);
  const router = useRouter();
  return useMutation({
    mutationFn: (p: RegisterPayload) => authApi.register(p),
    onSuccess: (data) => {
      setSession(data);
      toast({ title: 'Account created', description: 'Welcome to FindIt AI.' });
      router.replace('/dashboard');
    },
    onError: (err: Error) => {
      toast({ variant: 'destructive', title: 'Registration failed', description: err.message });
    },
  });
}

export function useLogout() {
  const tokens = useAuthStore((s) => s.tokens);
  const clear = useAuthStore((s) => s.clear);
  const qc = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async () => {
      if (tokens?.refreshToken) {
        await authApi.logout(tokens.refreshToken).catch(() => undefined);
      }
    },
    onSettled: () => {
      clear();
      qc.clear();
      router.replace('/');
    },
  });
}
