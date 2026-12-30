import { Text } from 'react-native';

import { Screen } from '@/components/screen';
import { strings } from '@/strings/en';

export default function RequestsScreen() {
  return (
    <Screen title={strings.requests.title}>
      <Text className="text-body text-text-muted">{strings.requests.body}</Text>
    </Screen>
  );
}
