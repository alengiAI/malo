import { useSaved } from '@/hooks/queries';
import type { Listing } from '@/data/types';
import { strings } from '@/strings/en';
import { colors } from '@/theme/tokens';

import { IconButton } from './ui';

export function SaveButton({ listing }: { listing: Listing }) {
  const { isSaved, toggle } = useSaved();
  const saved = isSaved(listing.id);
  return (
    <IconButton
      icon={saved ? 'heart' : 'heart-outline'}
      label={saved ? strings.listing.unsave : strings.listing.save}
      color={saved ? colors.heart : undefined}
      onPress={() => toggle(listing)}
    />
  );
}
