'use client';
import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usersApi } from '@/features/api/users';
import { adminApi } from '@/features/api/admin';
import type { UserRole } from '@/types/api';
import { toast } from '@/components/ui/toaster';
import { Pagination } from '@/components/ui/pagination';

export default function AdminUsersPage() {
  const [skip, setSkip] = React.useState(0);
  const take = 20;
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'users', skip], queryFn: () => usersApi.list({ skip, take }) });

  const setRole = useMutation({
    mutationFn: (p: { id: string; role: UserRole }) => adminApi.setUserRole(p.id, p.role),
    onSuccess: () => {
      toast({ title: 'Role updated' });
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
  const setActive = useMutation({
    mutationFn: (p: { id: string; isActive: boolean }) => adminApi.setUserActive(p.id, p.isActive),
    onSuccess: () => {
      toast({ title: 'Status updated' });
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Users</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {q.isPending ? (
          <>
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </>
        ) : (q.data?.items.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">No users.</p>
        ) : (
          <ul className="divide-y rounded-md border">
            {q.data!.items.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div>
                  <p className="font-medium">{u.profile?.displayName ?? u.email}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={u.isActive ? 'success' : 'muted'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                  <Select value={u.role} onValueChange={(v) => setRole.mutate({ id: u.id, role: v as UserRole })}>
                    <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USER">User</SelectItem>
                      <SelectItem value="SECURITY">Security</SelectItem>
                      <SelectItem value="MODERATOR">Moderator</SelectItem>
                      <SelectItem value="ADMIN">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    variant={u.isActive ? 'destructive' : 'outline'}
                    onClick={() => setActive.mutate({ id: u.id, isActive: !u.isActive })}
                  >
                    {u.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {q.data ? (
          <Pagination skip={skip} take={take} total={q.data.total} onChange={setSkip} />
        ) : null}
      </CardContent>
    </Card>
  );
}
