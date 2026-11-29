'use client';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from '@/components/ui/select';
import { useRegister } from './use-auth';
import { taxonomyApi } from '@/features/api/taxonomy';
import { Loader2 } from 'lucide-react';
import type { College } from '@/types/api';

const schema = z.object({
  displayName: z.string().min(2, 'Enter your name.').max(80),
  email: z.string().email('Enter a valid email.'),
  password: z
    .string()
    .min(10, 'At least 10 characters.')
    .regex(/[A-Z]/, 'Include an uppercase letter.')
    .regex(/[a-z]/, 'Include a lowercase letter.')
    .regex(/[0-9]/, 'Include a digit.'),
  collegeId: z.string().uuid({ message: 'Pick your college.' }),
});

type FormValues = z.infer<typeof schema>;

export function RegisterForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { displayName: '', email: '', password: '', collegeId: '' },
  });
  const colleges = useQuery({ queryKey: ['colleges'], queryFn: taxonomyApi.colleges });
  const registerMut = useRegister();

  const collegeId = watch('collegeId');

  // Group colleges by their university (or a "Standalone" bucket).
  const grouped = React.useMemo(() => groupByUniversity(colleges.data ?? []), [colleges.data]);

  return (
    <form
      onSubmit={handleSubmit((v) =>
        registerMut.mutate({
          email: v.email,
          password: v.password,
          displayName: v.displayName,
          collegeId: v.collegeId,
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
        <Label>
          College <span className="text-destructive">*</span>
        </Label>
        <Select value={collegeId ?? ''} onValueChange={(v) => setValue('collegeId', v, { shouldValidate: true })}>
          <SelectTrigger>
            <SelectValue placeholder={colleges.isPending ? 'Loading colleges…' : 'Pick your college'} />
          </SelectTrigger>
          <SelectContent>
            {grouped.map((g) => (
              <SelectGroup key={g.key}>
                <SelectLabel className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {g.label}
                </SelectLabel>
                {g.items.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          You&rsquo;ll only see lost &amp; found reports from your own college.
        </p>
        {errors.collegeId && <p className="text-xs text-destructive">{errors.collegeId.message}</p>}
      </div>
      <Button type="submit" className="w-full" disabled={registerMut.isPending}>
        {registerMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Create account
      </Button>
    </form>
  );
}

function groupByUniversity(colleges: College[]) {
  const standalone: College[] = [];
  const byUni = new Map<string, { id: string; name: string; items: College[] }>();
  for (const c of colleges) {
    if (c.university && c.universityId) {
      const existing = byUni.get(c.universityId);
      if (existing) existing.items.push(c);
      else byUni.set(c.universityId, { id: c.universityId, name: c.university.name, items: [c] });
    } else {
      standalone.push(c);
    }
  }
  const out: { key: string; label: string; items: College[] }[] = [];
  for (const u of byUni.values()) out.push({ key: `uni:${u.id}`, label: u.name, items: u.items });
  if (standalone.length) out.push({ key: 'standalone', label: 'Standalone colleges', items: standalone });
  return out;
}
