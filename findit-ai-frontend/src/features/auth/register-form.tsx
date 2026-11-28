'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRegister } from './use-auth';
import { taxonomyApi } from '@/features/api/taxonomy';
import { Loader2 } from 'lucide-react';

const schema = z.object({
  displayName: z.string().min(2, 'Enter your name.').max(80),
  email: z.string().email('Enter a valid email.'),
  password: z
    .string()
    .min(10, 'At least 10 characters.')
    .regex(/[A-Z]/, 'Include an uppercase letter.')
    .regex(/[a-z]/, 'Include a lowercase letter.')
    .regex(/[0-9]/, 'Include a digit.'),
  campusId: z.string().uuid().optional().or(z.literal('')),
});

type FormValues = z.infer<typeof schema>;

export function RegisterForm() {
  const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { displayName: '', email: '', password: '', campusId: '' },
  });
  const campuses = useQuery({ queryKey: ['campuses'], queryFn: taxonomyApi.campuses });
  const registerMut = useRegister();

  const campusId = watch('campusId');

  return (
    <form
      onSubmit={handleSubmit((v) =>
        registerMut.mutate({
          email: v.email,
          password: v.password,
          displayName: v.displayName,
          campusId: v.campusId ? v.campusId : undefined,
        }),
      )}
      className="space-y-4"
      noValidate
    >
      <div className="space-y-2">
        <Label htmlFor="displayName">Display name</Label>
        <Input id="displayName" {...register('displayName')} autoComplete="name" />
        {errors.displayName && <p className="text-xs text-destructive">{errors.displayName.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" {...register('email')} />
        {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input id="password" type="password" autoComplete="new-password" {...register('password')} />
        {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
      </div>
      <div className="space-y-2">
        <Label>Campus (optional)</Label>
        <Select value={campusId ?? ''} onValueChange={(v) => setValue('campusId', v)}>
          <SelectTrigger>
            <SelectValue placeholder={campuses.isPending ? 'Loading…' : 'Choose a campus'} />
          </SelectTrigger>
          <SelectContent>
            {(campuses.data ?? []).map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" className="w-full" disabled={registerMut.isPending}>
        {registerMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Create account
      </Button>
    </form>
  );
}
