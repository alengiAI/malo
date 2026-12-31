import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import type { Filters, Listing } from '@/data/types';

/** Keys starting with 'me' hold private data and are cleared on sign-out. */
const keys = {
  listings: (filters: Filters) => ['listings', filters] as const,
  listing: (id: string) => ['listing', id] as const,
  saved: (userId: string | null) => ['me', userId, 'saved'] as const,
  requests: (userId: string | null) => ['me', userId, 'requests'] as const,
  profile: (userId: string | null) => ['me', userId, 'profile'] as const,
  swapHomes: (userId: string | null) => ['me', userId, 'swap-homes'] as const,
  swapHome: (id: string) => ['me', 'swap-home', id] as const,
  mySwapHome: (userId: string | null) => ['me', userId, 'my-swap-home'] as const,
  swapProposals: (userId: string | null) => ['me', userId, 'swap-proposals'] as const,
};

export const useListings = (filters: Filters) =>
  useQuery({
    queryKey: keys.listings(filters),
    queryFn: () => api.searchListings(filters),
    placeholderData: keepPreviousData,
  });

export const useListing = (id: string, enabled = true) =>
  useQuery({ queryKey: keys.listing(id), queryFn: () => api.getListing(id), enabled });

export function useSavedListings() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: keys.saved(userId),
    queryFn: () => api.getSavedListings(),
    enabled: userId !== null,
  });
}

export function useSaved() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const { data } = useSavedListings();
  const key = keys.saved(userId);

  const { mutate } = useMutation({
    mutationFn: ({ listing, saved }: { listing: Listing; saved: boolean }) =>
      api.setSaved(listing.id, saved),
    // Fill the heart straight away, and undo it if the server refuses.
    onMutate: async ({ listing, saved }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Listing[]>(key);
      queryClient.setQueryData<Listing[]>(key, (list = []) => {
        const others = list.filter((item) => item.id !== listing.id);
        return saved ? [listing, ...others] : others;
      });
      return { previous };
    },
    onError: (_error, _input, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  const isSaved = (id: string) => data?.some((item) => item.id === id) ?? false;
  return {
    isSaved,
    toggle: (listing: Listing) =>
      userId ? mutate({ listing, saved: !isSaved(listing.id) }) : router.push('/sign-in'),
  };
}

export function useRequests() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: keys.requests(userId),
    queryFn: () => api.getRequests(),
    enabled: userId !== null,
  });
}

export function useProfile() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: keys.profile(userId),
    queryFn: () => api.getProfile(),
    enabled: userId !== null,
  });
}

export function useSwapHomes() {
  const { userId } = useAuth();
  return useQuery({ queryKey: keys.swapHomes(userId), queryFn: () => api.getSwapHomes() });
}

export const useSwapHome = (id: string, enabled = true) =>
  useQuery({ queryKey: keys.swapHome(id), queryFn: () => api.getSwapHome(id), enabled });

export function useMySwapHome() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: keys.mySwapHome(userId),
    queryFn: () => api.getMySwapHome(),
    enabled: userId !== null,
  });
}

export function useSwapProposals() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: keys.swapProposals(userId),
    queryFn: () => api.getSwapProposals(),
    enabled: userId !== null,
    // Look for an answer while one is expected, until push notifications do this.
    refetchInterval: ({ state }) =>
      state.data?.some((item) => item.status === 'pending' || item.status === 'accepted')
        ? 8000
        : false,
  });
}

/** Runs an action, then refreshes the signed-in person's data. */
export function useAction<Input, Output>(action: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['me'] }),
  });
}
