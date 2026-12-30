import { parseEnv } from '@/config/env';

const valid = {
  EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co/',
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
  EXPO_PUBLIC_LISTING_MEDIA_BUCKET: 'listing-media',
  EXPO_PUBLIC_APP_URL: 'https://malo.example',
};

test('returns the settings, without trailing slashes on URLs', () => {
  expect(parseEnv(valid)).toEqual({
    supabaseUrl: 'https://example.supabase.co',
    supabasePublishableKey: 'sb_publishable_test',
    listingMediaBucket: 'listing-media',
    appUrl: 'https://malo.example',
  });
});

test('names every missing or blank setting', () => {
  expect(() =>
    parseEnv({ ...valid, EXPO_PUBLIC_SUPABASE_URL: undefined, EXPO_PUBLIC_APP_URL: ' ' }),
  ).toThrow('EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_APP_URL');
});

test('rejects a URL without http or https', () => {
  expect(() => parseEnv({ ...valid, EXPO_PUBLIC_APP_URL: 'malo.example' })).toThrow(
    'EXPO_PUBLIC_APP_URL must be a full URL',
  );
});
