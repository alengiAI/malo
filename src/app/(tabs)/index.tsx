import { Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { strings } from '@/strings/en';

const modes = [
  { title: strings.home.stayTitle, body: strings.home.stayBody },
  { title: strings.home.rentTitle, body: strings.home.rentBody },
];

export default function HomeScreen() {
  return (
    <Screen title={strings.home.title}>
      <View className="gap-md md:flex-row">
        {modes.map(({ title, body }) => (
          <View
            key={title}
            className="gap-sm rounded-md border border-border bg-surface p-md md:flex-1"
          >
            <Text className="text-title font-bold text-primary">{title}</Text>
            <Text className="text-body text-text-muted">{body}</Text>
            <View className="self-start rounded-full bg-neutral-soft px-sm py-xs">
              <Text className="text-caption text-neutral">{strings.home.comingSoon}</Text>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}
