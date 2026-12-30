const REQUIRED = [
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'EXPO_PUBLIC_LISTING_MEDIA_BUCKET',
  'EXPO_PUBLIC_APP_URL',
] as const;

type RawEnv = Record<(typeof REQUIRED)[number], string | undefined>;

function requireHttpUrl(name: string, value: string) {
  if (!/^https?:\/\/[^\s/]+/.test(value)) {
    throw new Error(`${name} must be a full URL starting with http:// or https://`);
  }
  return value.replace(/\/+$/, '');
}

export function parseEnv(raw: RawEnv) {
  const missing = REQUIRED.filter((name) => !raw[name]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing environment settings: ${missing.join(', ')}. Copy .env.example to .env and fill them in.`,
    );
  }
  const read = (name: (typeof REQUIRED)[number]) => raw[name]!.trim();

  return {
    supabaseUrl: requireHttpUrl('EXPO_PUBLIC_SUPABASE_URL', read('EXPO_PUBLIC_SUPABASE_URL')),
    supabasePublishableKey: read('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'),
    listingMediaBucket: read('EXPO_PUBLIC_LISTING_MEDIA_BUCKET'),
    appUrl: requireHttpUrl('EXPO_PUBLIC_APP_URL', read('EXPO_PUBLIC_APP_URL')),
  };
}

/** Expo only inlines variables written out in full, so do not read these dynamically. */
export function getEnv() {
  return parseEnv({
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    EXPO_PUBLIC_LISTING_MEDIA_BUCKET: process.env.EXPO_PUBLIC_LISTING_MEDIA_BUCKET,
    EXPO_PUBLIC_APP_URL: process.env.EXPO_PUBLIC_APP_URL,
  });
}

/** False while .env is missing or still holds the placeholders from .env.example. */
export function isSupabaseConfigured() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
  return (
    url !== '' && key !== '' && !url.includes('your-project-ref') && !key.includes('replace_me')
  );
}
