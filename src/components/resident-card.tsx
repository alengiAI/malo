import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import type { Profile } from '@/data/types';
import { displayPhone } from '@/lib/phone';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';
import { themes } from '@/theme/tokens';

import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
import { Txt } from './ui';

const t = strings.profile;
const AnimatedRect = Animated.createAnimatedComponent(Rect);

/** The card is the same blue street in both looks. */
const SKY = themes.light.colors.primary;
const FAR = '#3F61E6';
const NEAR = '#1A36A8';
const DIM = '#4A69E0';
/** Windows of the near houses. The third one belongs to this person. */
const WINDOWS = [
  [34, 78],
  [124, 62],
  [150, 62],
  [292, 60],
  [318, 60],
] as const;
const MINE = 2;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

/** A street of Lilongwe roofs. The light in one window comes on when this person lists a home. */
function Street({ lit }: { lit: boolean }) {
  const light = useSharedValue(0);
  useEffect(() => {
    light.set(withDelay(500, withTiming(lit ? 1 : 0, { duration: 700 })));
  }, [light, lit]);
  const glow = useAnimatedProps(() => ({ opacity: light.get() }));
  return (
    <Svg width="100%" height={104} viewBox="0 0 360 104" preserveAspectRatio="xMidYMax slice">
      <Path
        fill={FAR}
        d="M52 104V58L86 34L120 58V104ZM176 104V50L214 24L252 50V104ZM250 104V66L274 50L298 66V104ZM336 104V60L366 40V104Z"
      />
      {/* A water tank on its stand, as beside so many homes here. */}
      <Path
        fill={NEAR}
        d="M204 52H236V78H204ZM202 48H238V52H202ZM207 78H211V104H207ZM229 78H233V104H229Z"
      />
      <Path
        fill={NEAR}
        d="M-6 104V76L40 50L86 76V104ZM98 104V56L92 60L88 54L143 18L198 54L194 60L188 56V104ZM252 104V54L246 58L242 52L311 12L380 52V104ZM332 20H344V36L332 30Z"
      />
      {WINDOWS.map(([x, y], i) => (
        <Rect
          key={x}
          x={x}
          y={y}
          width={14}
          height={18}
          rx={2}
          fill={DIM}
          opacity={i % 2 ? 0.5 : 0.85}
        />
      ))}
      <AnimatedRect
        animatedProps={glow}
        x={WINDOWS[MINE][0]}
        y={WINDOWS[MINE][1]}
        width={14}
        height={18}
        rx={2}
        fill={themes.light.colors.accent}
      />
    </Svg>
  );
}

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
      style={{ boxShadow: shadows.card, backgroundColor: SKY }}
      className="rounded-xl"
    >
      <View className="overflow-hidden rounded-xl">
        <View className="flex-row items-center gap-md px-[22px] pt-[24px]">
          <View className="h-[64px] w-[64px] items-center justify-center rounded-full bg-on-primary">
            {profile.name ? (
              <Txt variant="title" accessibilityRole="text" style={{ color: SKY }}>
                {initials(profile.name)}
              </Txt>
            ) : (
              <Icon name="person" size={28} color={SKY} />
            )}
          </View>
          <View className="flex-1 gap-[2px]">
            <Txt
              variant="title"
              accessibilityRole="text"
              numberOfLines={1}
              className="text-on-primary"
            >
              {profile.name ?? t.newMember}
            </Txt>
            <View className="flex-row items-center gap-[6px]">
              <Icon name="verified" size={19} color={SKY} fill="#FFFFFF" />
              <Txt variant="label" numberOfLines={1} className="flex-1 text-on-primary">
                {displayPhone(profile.phone)}
              </Txt>
            </View>
          </View>
          <Icon name="edit" size={22} color="#FFFFFF" />
        </View>
        <View className="mt-[14px]">
          <Street lit={hasHome} />
        </View>
      </View>
    </PressableScale>
  );
}
