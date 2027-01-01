import { View } from 'react-native';

import type { Profile } from '@/data/types';
import { displayPhone } from '@/lib/phone';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
import { PANEL, Street } from './street';
import { Txt } from './ui';

const t = strings.profile;
/** The window that belongs to this person. Its light comes on when they list a home. */
const MINE = [2] as const;
const NONE = [] as const;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

type Props = { profile: Profile; hasHome: boolean; onPress: () => void };

/** Who you are on Malo, as a card. Pressing it opens your details. */
export function ResidentCard({ profile, hasHome, onPress }: Props) {
  const { shadows } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t.details}
      scaleTo={0.98}
      onPress={onPress}
      style={{ boxShadow: shadows.card, backgroundColor: PANEL }}
      className="rounded-xl"
    >
      <View className="overflow-hidden rounded-xl">
        <View className="flex-row items-center gap-md px-[22px] pt-[24px]">
          <View className="h-[64px] w-[64px] items-center justify-center rounded-full bg-on-dark">
            {profile.name ? (
              <Txt variant="title" accessibilityRole="text" style={{ color: PANEL }}>
                {initials(profile.name)}
              </Txt>
            ) : (
              <Icon name="person" size={28} color={PANEL} />
            )}
          </View>
          <View className="flex-1 gap-[2px]">
            <Txt
              variant="title"
              accessibilityRole="text"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              className="text-on-dark"
            >
              {profile.name ?? t.newMember}
            </Txt>
            <View className="flex-row items-center gap-[6px]">
              <Icon name="verified" size={19} color={PANEL} fill="#FFFFFF" />
              <Txt variant="label" numberOfLines={1} className="flex-1 text-on-dark">
                {displayPhone(profile.phone)}
              </Txt>
            </View>
          </View>
          <Icon name="edit" size={22} color="#FFFFFF" />
        </View>
        <View className="mt-[14px]">
          <Street lit={hasHome ? MINE : NONE} height={104} />
        </View>
      </View>
    </PressableScale>
  );
}
