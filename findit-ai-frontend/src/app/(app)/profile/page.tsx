'use client';
import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { Badge } from '@/components/ui/badge';
import { usersApi } from '@/features/api/users';
import { taxonomyApi } from '@/features/api/taxonomy';
import { toast } from '@/components/ui/toaster';
import { useAuthStore } from '@/lib/auth-store';
import { Loader2 } from 'lucide-react';

const schema = z.object({
  displayName: z.string().min(2).max(80).optional(),
  phoneNumber: z.string().regex(/^\+?[1-9]\d{6,14}$/).optional().or(z.literal('')),
  language: z.enum(['en', 'hi']).optional(),
  collegeId: z.string().uuid().optional().or(z.literal('')),
});

type FormValues = z.infer<typeof schema>;

export default function ProfilePage() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const me = useQuery({ queryKey: ['users', 'me'], queryFn: usersApi.me });
  const colleges = useQuery({ queryKey: ['colleges'], queryFn: taxonomyApi.colleges });

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (!me.data) return;
    reset({
      displayName: me.data.profile?.displayName ?? '',
      phoneNumber: me.data.profile?.phoneNumber ?? '',
      language: me.data.profile?.language ?? 'en',
      collegeId: me.data.profile?.collegeId ?? me.data.collegeId ?? '',
    });
  }, [me.data, reset]);

  const save = useMutation({
    mutationFn: (v: FormValues) =>
      usersApi.updateMe({
        displayName: v.displayName,
        phoneNumber: v.phoneNumber || undefined,
        language: v.language,
        collegeId: v.collegeId || undefined,
      }),
    onSuccess: () => {
      toast({ title: 'Profile updated' });
      qc.invalidateQueries({ queryKey: ['users', 'me'] });
    },
    onError: (err: Error) => toast({ variant: 'destructive', title: 'Update failed', description: err.message }),
  });

  return (
    <div className="container max-w-2xl space-y-6 py-8">
      <h1 className="text-3xl font-semibold sm:text-4xl">Profile</h1>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            Account <Badge variant="muted">{user?.role}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {me.isPending ? (
            <Skeleton className="h-64" />
          ) : me.isError ? (
            <ErrorState title="Could not load your profile" onRetry={() => void me.refetch()} />
          ) : (
            <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="profile-email">Email</Label>
                <Input id="profile-email" value={me.data?.email ?? ''} readOnly />
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile-name">Display name</Label>
                <Input id="profile-name" {...register('displayName')} />
                {errors.displayName && <p className="text-xs text-destructive">{errors.displayName.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile-phone">Phone number (optional)</Label>
                <Input id="profile-phone" type="tel" {...register('phoneNumber')} placeholder="+91…" />
                {errors.phoneNumber && <p className="text-xs text-destructive">{errors.phoneNumber.message}</p>}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="profile-language">Preferred language</Label>
                  <Select value={watch('language') ?? 'en'} onValueChange={(v) => setValue('language', v as 'en' | 'hi')}>
                    <SelectTrigger id="profile-language"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="hi">हिंदी</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-college">College</Label>
                  <Select value={watch('collegeId') ?? ''} onValueChange={(v) => setValue('collegeId', v)}>
                    <SelectTrigger id="profile-college"><SelectValue placeholder="Choose a college" /></SelectTrigger>
                    <SelectContent>
                      {(colleges.data ?? []).map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save changes
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
