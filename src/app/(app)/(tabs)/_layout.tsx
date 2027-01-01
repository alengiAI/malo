import { NativeTabs } from 'expo-router/native-tabs';

import { useSwapProposals } from '@/hooks/queries';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';
import { fonts } from '@/theme/tokens';

/** The Lucide icons of the app as images, because the phone draws this bar itself. */
const icons = {
  explore: require('../../../../assets/images/tabs/explore.png'),
  swap: require('../../../../assets/images/tabs/swap.png'),
  saved: require('../../../../assets/images/tabs/saved.png'),
  requests: require('../../../../assets/images/tabs/requests.png'),
  profile: require('../../../../assets/images/tabs/profile.png'),
};

/** The phone's own tab bar: Liquid Glass on iOS 26, Material on Android. */
export default function TabLayout() {
  const { colors } = useTheme();
  const { data: proposals = [] } = useSwapProposals();
  const waiting = proposals.filter(
    (item) => item.direction === 'received' && item.status === 'pending',
  ).length;
  return (
    <NativeTabs
      minimizeBehavior="onScrollDown"
      tintColor={colors.tint}
      labelStyle={{ fontFamily: fonts.semibold, fontSize: 11 }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{strings.tabs.home}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons.explore} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="swap">
        <NativeTabs.Trigger.Label>{strings.tabs.swap}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons.swap} renderingMode="template" />
        {waiting > 0 && <NativeTabs.Trigger.Badge>{String(waiting)}</NativeTabs.Trigger.Badge>}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="saved">
        <NativeTabs.Trigger.Label>{strings.tabs.saved}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons.saved} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="requests">
        <NativeTabs.Trigger.Label>{strings.tabs.requests}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons.requests} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>{strings.tabs.profile}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons.profile} renderingMode="template" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
