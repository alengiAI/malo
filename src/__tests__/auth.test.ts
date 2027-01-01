import type { SupabaseClient } from '@supabase/supabase-js';

import { createSupabaseApi } from '@/data/supabase-api';

type Listener = (event: string, session: { user: { id: string } } | null) => void;

test('opening the app without internet does not sign anyone out', () => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test-project.supabase.co';
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'test-key';
  process.env.EXPO_PUBLIC_LISTING_MEDIA_BUCKET = 'test';
  process.env.EXPO_PUBLIC_APP_URL = 'https://malo.test';
  const key = 'sb-test-project-auth-token';
  localStorage.setItem(key, JSON.stringify({ user: { id: 'resident' } }));

  let emit: Listener = () => {};
  const onAuthStateChange = (listener: Listener) => {
    emit = listener;
    return { data: { subscription: { unsubscribe: () => {} } } };
  };
  const db = {
    auth: { onAuthStateChange },
    storage: { from: () => null },
  } as unknown as SupabaseClient;
  const seen: (string | null)[] = [];
  createSupabaseApi(db).onAuthChange((userId) => seen.push(userId));
  expect(seen).toEqual(['resident']);

  emit('INITIAL_SESSION', null);
  expect(seen.at(-1)).toBe('resident');

  localStorage.removeItem(key);
  emit('SIGNED_OUT', null);
  expect(seen.at(-1)).toBeNull();
});
