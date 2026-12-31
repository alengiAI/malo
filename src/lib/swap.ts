import type { SwapHome } from '@/data/types';

type Wish = Pick<SwapHome, 'area' | 'bedrooms' | 'wantedAreas' | 'minBedrooms'>;

/** How two homes fit together, seen from the side of the first one. */
export function compareSwap(mine: Wish, theirs: Wish) {
  return {
    iWantTheirs: mine.wantedAreas.includes(theirs.area),
    theyWantMine: theirs.wantedAreas.includes(mine.area),
    bigEnoughForMe: theirs.bedrooms >= mine.minBedrooms,
    bigEnoughForThem: mine.bedrooms >= theirs.minBedrooms,
  };
}

export const isDirectMatch = (mine: Wish, theirs: Wish) =>
  Object.values(compareSwap(mine, theirs)).every(Boolean);

/** Direct matches first, then homes in the areas I want, then everything else. */
export function groupSwaps(mine: Wish, homes: SwapHome[]) {
  const direct: SwapHome[] = [];
  const wanted: SwapHome[] = [];
  const others: SwapHome[] = [];
  for (const home of homes) {
    if (isDirectMatch(mine, home)) direct.push(home);
    else if (mine.wantedAreas.includes(home.area)) wanted.push(home);
    else others.push(home);
  }
  return { direct, wanted, others };
}
