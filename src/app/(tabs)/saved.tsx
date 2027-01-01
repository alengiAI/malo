import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import Animated, { LinearTransition, ZoomOut } from 'react-native-reanimated';

import { TileCard } from '@/components/listing-card';
import { Screen } from '@/components/screen';
import { Showcase } from '@/components/showcase';
import { SignedOut } from '@/components/signed-out';
import { ErrorMessage, Loading } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { useSavedListings } from '@/hooks/queries';
import { strings } from '@/strings/en';
import { layout } from '@/theme/tokens';

const t = strings.saved;
const GAP = 14;

export default function SavedScreen() {
  const { userId } = useAuth();
  const { data, isPending, isError, refetch } = useSavedListings();
  const { width } = useWindowDimensions();
  const tile = (Math.min(width - 40, layout.maxContentWidth) - GAP) / 2;

  return (
    <Screen title={t.title}>
      {!userId ? (
        <SignedOut title={t.signedOutTitle} body={t.signedOut} />
      ) : isPending ? (
        <Loading />
      ) : isError ? (
        <ErrorMessage onRetry={refetch} />
      ) : data.length === 0 ? (
        <Showcase
          title={t.emptyTitle}
          body={t.emptyBody}
          action={{ title: t.browse, onPress: () => router.navigate('/') }}
        />
      ) : (
        <View className="flex-row" style={{ gap: GAP }}>
          {/* Two columns with different photo heights, so it reads as a collection. */}
          {[0, 1].map((column) => (
            <View key={column} style={{ width: tile, gap: GAP }}>
              {data.map(
                (listing, i) =>
                  i % 2 === column && (
                    <Animated.View
                      key={listing.id}
                      layout={LinearTransition.springify().damping(20)}
                      exiting={ZoomOut.duration(180)}
                    >
                      <TileCard
                        listing={listing}
                        mode={listing.mode === 'rent' ? 'rent' : 'stay'}
                        width={tile}
                        ratio={(Math.floor(i / 2) + column) % 2 === 0 ? 1.4 : 1.05}
                      />
                    </Animated.View>
                  ),
              )}
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}
