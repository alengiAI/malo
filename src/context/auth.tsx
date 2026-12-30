import { useQueryClient } from '@tanstack/react-query';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { api } from '@/data/api';

type Auth = { userId: string | null; ready: boolean };

const AuthContext = createContext<Auth>({ userId: null, ready: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<Auth>({ userId: null, ready: false });
  const queryClient = useQueryClient();

  useEffect(
    () =>
      api.onAuthChange((userId) => {
        setAuth((previous) => {
          return previous.ready && previous.userId === userId ? previous : { userId, ready: true };
        });
        // One person's private data must not stay behind for the next.
        if (!userId) queryClient.removeQueries({ queryKey: ['me'] });
      }),
    [queryClient],
  );

  return <AuthContext value={auth}>{children}</AuthContext>;
}

export const useAuth = () => use(AuthContext);
