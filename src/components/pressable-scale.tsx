import { cssInterop } from 'nativewind';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style'> & {
  /** How far it shrinks while pressed. Large surfaces need less. */
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  className?: string;
};

const spring = { damping: 18, stiffness: 320, mass: 0.6 };

function ScalingPressable({ scaleTo = 0.96, style, onPressIn, onPressOut, ...props }: Props) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      onPressIn={(event) => {
        scale.set(withSpring(scaleTo, spring));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.set(withSpring(1, spring));
        onPressOut?.(event);
      }}
      {...props}
      style={[style, animated]}
    />
  );
}

/** Every touchable surface uses this, so pressing always feels the same. */
export const PressableScale = cssInterop(ScalingPressable, { className: 'style' });
