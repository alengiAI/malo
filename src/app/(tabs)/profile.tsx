import { Text } from 'react-native';

import { Screen } from '@/components/screen';
import { strings } from '@/strings/en';

export default function ProfileScreen() {
  return (
    <Screen title={strings.profile.title}>
      <Text className="text-body text-text-muted">{strings.profile.body}</Text>
    </Screen>
  );
}
