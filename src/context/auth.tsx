import { useQueryClient } from '@tanstack/react-query';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { api } from '@/data/api';

type Auth = {
  userId: string | null;
  /** False until we know whether someone is signed in. */
  ready: boolean;
  /** Only people who are signed in see the app. Everyone else sees the login page. */
  signedIn: boolean;
  /**
   * A code by SMS already signs the person in, before their new password is saved. This keeps them
   * on the login page until it is.
   */
  setFinishing: (finishing: boolean) => void;
};

const AuthContext = createContext<Auth>({
  userId: null,
  ready: false,
  signedIn: false,
  setFinishing: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<{ userId: string | null; ready: boolean }>({
    userId: null,
    ready: false,
  });
  const [finishing, setFinishing] = useState(false);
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

  return (
    <AuthContext value={{ ...auth, signedIn: auth.userId !== null && !finishing, setFinishing }}>
      {children}
    </AuthContext>
  );
}

export const useAuth = () => use(AuthContext);
