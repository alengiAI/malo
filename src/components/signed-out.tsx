import { router } from 'expo-router';

import { strings } from '@/strings/en';

import { Showcase } from './showcase';

export const SignedOut = ({ title, body }: { title: string; body: string }) => (
  <Showcase
    title={title}
    body={body}
    action={{ title: strings.common.signIn, onPress: () => router.push('/sign-in') }}
  />
);
