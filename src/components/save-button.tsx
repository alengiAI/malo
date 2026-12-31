import { toast } from 'sonner-native';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import { useAuth } from '@/context/auth';
import type { Listing } from '@/data/types';
import { useSaved } from '@/hooks/queries';
import { haptics } from '@/lib/haptics';
import { strings } from '@/strings/en';
import { colors } from '@/theme/tokens';

import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
import { IconButton } from './ui';

type Props = { listing: Listing; look?: 'photo' | 'glass' };

export function SaveButton({ listing, look = 'photo' }: Props) {
  const { userId } = useAuth();
  const { isSaved, toggle } = useSaved();
  const saved = isSaved(listing.id);
  const scale = useSharedValue(1);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const label = saved ? strings.listing.unsave : strings.listing.save;

  function press() {
    if (userId) {
      if (saved) haptics.tap();
      else haptics.success();
      scale.set(withSequence(withSpring(1.35, { stiffness: 500 }), withSpring(1)));
      toast(saved ? strings.saved.removed : strings.saved.added);
    }
    toggle(listing);
  }

  if (look === 'glass') {
    return (
      <Animated.View style={pop}>
        <IconButton
          icon="heart"
          label={label}
          look="glass"
          filled={saved}
          color={saved ? colors.heart : colors.text}
          onPress={press}
        />
      </Animated.View>
    );
  }
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={press}
      hitSlop={10}
      scaleTo={0.85}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
    >
      {/* A soft fill under a white outline keeps the heart visible on any photo. */}
      <Animated.View style={pop}>
        <Icon
          name="heart"
          size={30}
          weight="fill"
          color={saved ? colors.heart : 'rgba(14,18,32,0.4)'}
        />
        <View style={{ position: 'absolute' }}>
          <Icon name="heart" size={30} weight="bold" color="#FFFFFF" />
        </View>
      </Animated.View>
    </PressableScale>
  );
}
