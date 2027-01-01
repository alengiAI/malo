import { useEffect, useState } from 'react';
import { View, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { haptics } from '@/lib/haptics';
import { formatMoney } from '@/lib/pricing';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

import { Txt } from './ui';

const HEIGHT = 92;
const THUMB = 32;
const STEPS = 24;
const line: ViewStyle = { position: 'absolute', top: HEIGHT - 2, height: 4, borderRadius: 2 };
const AnimatedRect = Animated.createAnimatedComponent(Rect);

const round = (value: number) => {
  const unit = 10 ** (Math.floor(Math.log10(value)) - 1);
  return Math.round(value / unit) * unit;
};

/** Smooth outline of how many places sit at each price, on a scale that suits wide price ranges. */
function outline(prices: number[], low: number, high: number, width: number) {
  const span = Math.log(high / low);
  const points = Array.from({ length: 41 }, (_, i) => {
    const at = i / 40;
    const weight = prices.reduce((sum, price) => {
      const distance = (Math.log(price / low) / span - at) / 0.075;
      return sum + Math.exp(-(distance * distance) / 2);
    }, 0);
    return { x: at * width, weight };
  });
  const peak = Math.max(...points.map((point) => point.weight));
  const line = points
    .map(
      ({ x, weight }) =>
        `L${x.toFixed(1)} ${(HEIGHT - 6 - (weight / peak) * (HEIGHT - 16)).toFixed(1)}`,
    )
    .join(' ');
  return `M0 ${HEIGHT} ${line} L${width} ${HEIGHT} Z`;
}

type Props = {
  prices: number[];
  value: number | null;
  onChange: (value: number | null) => void;
};

/** Drag to set the highest price. The curve shows where the places are. */
export function PriceCurve({ prices, value, onChange }: Props) {
  const { colors, shadows } = useTheme();
  const [width, setWidth] = useState(0);
  const low = Math.min(...prices) * 0.8;
  const high = Math.max(...prices) * 1.1;
  const priceAt = (step: number) =>
    step >= STEPS ? null : round(low * (high / low) ** (step / STEPS));
  const stepOf = (price: number | null) =>
    price === null
      ? STEPS
      : Math.min(
          STEPS,
          Math.max(1, Math.round((Math.log(price / low) / Math.log(high / low)) * STEPS)),
        );

  const step = stepOf(value);
  const position = useSharedValue(1);
  const start = useSharedValue(0);
  const last = useSharedValue(step);
  const dragging = useSharedValue(false);

  function settle(next: number) {
    haptics.select();
    onChange(priceAt(next));
  }

  const pan = Gesture.Pan()
    .activeOffsetX([-4, 4])
    .onStart(() => {
      start.set(position.get());
      last.set(step);
      dragging.set(true);
    })
    .onUpdate((event) => {
      const at = Math.min(1, Math.max(1 / STEPS, start.get() + event.translationX / width));
      position.set(at);
      const next = Math.round(at * STEPS);
      if (next !== last.get()) {
        last.set(next);
        scheduleOnRN(settle, next);
      }
    })
    .onFinalize(() => {
      dragging.set(false);
      position.set(withSpring(last.get() / STEPS, { damping: 20, stiffness: 260 }));
    });

  // Follow changes made elsewhere, such as "Clear all".
  useEffect(() => {
    if (!dragging.get()) position.set(withSpring(step / STEPS, { damping: 20, stiffness: 260 }));
  }, [step, dragging, position]);

  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: position.get() * width - THUMB / 2 }],
  }));
  const track = useAnimatedStyle(() => ({ width: position.get() * width }));
  const clip = useAnimatedProps(() => ({ width: position.get() * width }));

  const path = width > 0 && prices.length > 0 ? outline(prices, low, high, width) : '';
  const label = value === null ? strings.filters.anyPrice : formatMoney(value);

  return (
    <View className="gap-md">
      <Txt variant="title" accessibilityRole="text">
        {value === null ? label : strings.filters.upTo(label)}
      </Txt>
      <GestureDetector gesture={pan}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={strings.filters.priceSlider}
          accessibilityValue={{ text: label }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(event) => {
            const next = step + (event.nativeEvent.actionName === 'increment' ? 1 : -1);
            const bounded = Math.min(STEPS, Math.max(1, next));
            position.set(bounded / STEPS);
            settle(bounded);
          }}
          style={{ height: HEIGHT + THUMB / 2, marginHorizontal: THUMB / 2 }}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        >
          {path !== '' && (
            <Svg width={width} height={HEIGHT}>
              <Defs>
                <ClipPath id="chosen">
                  <AnimatedRect x={0} y={0} height={HEIGHT} animatedProps={clip} />
                </ClipPath>
              </Defs>
              <Path d={path} fill={colors.surface} />
              <G clipPath="url(#chosen)">
                <Path d={path} fill={colors['primary-soft']} />
              </G>
            </Svg>
          )}
          <View style={[line, { width: '100%', backgroundColor: colors.border }]} />
          <Animated.View style={[line, { backgroundColor: colors.primary }, track]} />
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: HEIGHT - THUMB / 2,
                width: THUMB,
                height: THUMB,
                borderRadius: THUMB / 2,
                backgroundColor: colors['on-primary'],
                borderWidth: 9,
                borderColor: colors.primary,
                boxShadow: shadows.floating,
              },
              thumb,
            ]}
          />
        </View>
      </GestureDetector>
    </View>
  );
}
