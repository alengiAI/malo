import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useWindowDimensions } from 'react-native';

import { strings } from '@/strings/en';
import { colors, fonts, layout } from '@/theme/tokens';

type IconName = ComponentProps<typeof Ionicons>['name'];

const tabs: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: strings.tabs.home, icon: 'search-outline' },
  { name: 'saved', title: strings.tabs.saved, icon: 'heart-outline' },
  { name: 'requests', title: strings.tabs.requests, icon: 'calendar-outline' },
  { name: 'profile', title: strings.tabs.profile, icon: 'person-outline' },
];

export default function TabLayout() {
  const { width } = useWindowDimensions();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarPosition: width >= layout.tabletBreakpoint ? 'left' : 'bottom',
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors['text-muted'],
        tabBarLabelStyle: { fontFamily: fonts.semibold },
      }}
    >
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={icon} color={color as string} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
