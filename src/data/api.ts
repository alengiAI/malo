import { isSupabaseConfigured } from '@/config/env';
import { getSupabase } from '@/lib/supabase';

import { createSampleApi } from './sample-api';
import { createSupabaseApi } from './supabase-api';

/** Sample data is for development only: a release build without a backend must fail loudly. */
function createApi() {
  if (isSupabaseConfigured()) return createSupabaseApi(getSupabase());
  if (!__DEV__) throw new Error('Supabase is not configured for this build');
  return createSampleApi();
}

export const api = createApi();
