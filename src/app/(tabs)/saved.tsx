import { Text } from 'react-native';

import { Screen } from '@/components/screen';
import { strings } from '@/strings/en';

export default function SavedScreen() {
  return (
    <Screen title={strings.saved.title}>
      <Text className="text-body text-text-muted">{strings.saved.body}</Text>
    </Screen>
  );
}
