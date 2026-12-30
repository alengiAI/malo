import { router } from 'expo-router';

import { strings } from '@/strings/en';

import { Button, Message, type IconName } from './ui';

type Props = { icon: IconName; title: string; body: string };

export const SignedOut = ({ icon, title, body }: Props) => (
  <Message icon={icon} title={title} body={body}>
    <Button title={strings.common.signIn} onPress={() => router.push('/sign-in')} />
  </Message>
);
