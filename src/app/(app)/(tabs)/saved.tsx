import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import { ListingCard } from '@/components/listing-card';
import { Screen } from '@/components/screen';
import { Showcase } from '@/components/showcase';
import { ErrorMessage, Loading } from '@/components/ui';
import { useSavedListings } from '@/hooks/queries';
import { strings } from '@/strings/en';

const t = strings.saved;

export default function SavedScreen() {
  const { data, isPending, isError, refetch } = useSavedListings();

  return (
    <Screen title={t.title}>
      {isPending ? (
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
        <View className="gap-lg">
          {data.map((listing, i) => (
            <Animated.View
              key={listing.id}
              entering={FadeInDown.delay(Math.min(i, 4) * 60)
                .springify()
                .damping(18)}
              exiting={FadeOut.duration(180)}
              layout={LinearTransition.springify().damping(20)}
            >
              <ListingCard listing={listing} mode={listing.mode === 'rent' ? 'rent' : 'stay'} />
            </Animated.View>
          ))}
        </View>
      )}
    </Screen>
  );
}
