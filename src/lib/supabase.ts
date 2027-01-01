import 'expo-sqlite/localStorage/install';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import { getEnv } from '@/config/env';

let client: SupabaseClient | undefined;

/** The name Supabase itself gives to the login it keeps on the phone. */
const sessionKey = () => `sb-${new URL(getEnv().supabaseUrl).hostname.split('.')[0]}-auth-token`;

/** Whose login is kept on this phone. Known at once, and without internet. */
export function storedUserId(): string | null {
  try {
    return JSON.parse(localStorage.getItem(sessionKey()) ?? 'null')?.user?.id ?? null;
  } catch {
    return null;
  }
}

/** Created on first use, so the app can open before a Supabase project is connected. */
export function getSupabase() {
  if (!client) {
    const env = getEnv();
    client = createClient(env.supabaseUrl, env.supabasePublishableKey, {
      auth: {
        storage: localStorage,
        storageKey: sessionKey(),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
    const { auth } = client;
    // Renew the login only while the app is open, as Supabase advises for mobile.
    AppState.addEventListener('change', (state) => {
      if (state === 'active') auth.startAutoRefresh();
      else auth.stopAutoRefresh();
    });
  }
  return client;
}
