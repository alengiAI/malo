import { View } from 'react-native';

import { ListingCard } from '@/components/listing-card';
import { Screen } from '@/components/screen';
import { SignedOut } from '@/components/signed-out';
import { ErrorMessage, Loading, Message } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { useSavedListings } from '@/hooks/queries';
import { strings } from '@/strings/en';

const t = strings.saved;

export default function SavedScreen() {
  const { userId } = useAuth();
  const { data, isPending, isError, refetch } = useSavedListings();

  return (
    <Screen title={t.title}>
      {!userId ? (
        <SignedOut icon="heart-outline" title={t.emptyTitle} body={t.signedOut} />
      ) : isPending ? (
        <Loading />
      ) : isError ? (
        <ErrorMessage onRetry={refetch} />
      ) : data.length === 0 ? (
        <Message icon="heart-outline" title={t.emptyTitle} body={t.emptyBody} />
      ) : (
        <View className="gap-lg">
          {data.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              mode={listing.mode === 'rent' ? 'rent' : 'stay'}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}
