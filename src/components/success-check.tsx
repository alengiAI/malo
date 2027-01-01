import { useEffect } from 'react';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const LENGTH = 60;

/** A disc that springs in, then a tick that draws itself. */
export function SuccessCheck() {
  const { colors } = useTheme();
  const disc = useSharedValue(0);
  const tick = useSharedValue(0);
  useEffect(() => {
    disc.set(withSpring(1, { damping: 11, stiffness: 160 }));
    tick.set(withDelay(220, withTiming(1, { duration: 320 })));
    haptics.success();
  }, [disc, tick]);
  const discStyle = useAnimatedStyle(() => ({ transform: [{ scale: disc.get() }] }));
  const tickProps = useAnimatedProps(() => ({ strokeDashoffset: LENGTH * (1 - tick.get()) }));
  return (
    <Animated.View
      style={[
        {
          width: 96,
          height: 96,
          borderRadius: 48,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        },
        discStyle,
      ]}
    >
      <Svg width={52} height={52} viewBox="0 0 52 52">
        <AnimatedPath
          d="M12 27 L22 37 L41 16"
          fill="none"
          stroke={colors['on-primary']}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={LENGTH}
          animatedProps={tickProps}
        />
      </Svg>
    </Animated.View>
  );
}
