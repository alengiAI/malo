import { useEffect } from 'react';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { themes } from '@/theme/tokens';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

/** The street is the same blue in both looks. */
export const SKY = themes.light.colors.primary;
const FAR = '#3F61E6';
const NEAR = '#1A36A8';
const DIM = '#4A69E0';
/** Windows of the near houses, from left to right. */
const WINDOWS = [
  [34, 78],
  [124, 62],
  [150, 62],
  [292, 60],
  [318, 60],
] as const;

function Light({ x, y, delay }: { x: number; y: number; delay: number | null }) {
  const light = useSharedValue(0);
  useEffect(() => {
    light.set(
      delay === null
        ? withTiming(0, { duration: 300 })
        : withDelay(delay, withTiming(1, { duration: 700 })),
    );
  }, [light, delay]);
  const glow = useAnimatedProps(() => ({ opacity: light.get() }));
  return (
    <AnimatedRect
      animatedProps={glow}
      x={x}
      y={y}
      width={14}
      height={18}
      rx={2}
      fill={themes.light.colors.accent}
    />
  );
}

/** A street of Lilongwe roofs. `lit` lists the windows with a light on, in the order they come on. */
export function Street({ lit, height }: { lit: readonly number[]; height: number }) {
  return (
    <Svg width="100%" height={height} viewBox="0 0 360 104" preserveAspectRatio="xMidYMax slice">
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
      {WINDOWS.map(([x, y], i) => (
        <Light key={x} x={x} y={y} delay={lit.includes(i) ? 500 + lit.indexOf(i) * 260 : null} />
      ))}
    </Svg>
  );
}
