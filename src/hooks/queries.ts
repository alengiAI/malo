import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import type { Filters, Listing } from '@/data/types';
import { nameFromId } from '@/lib/places';

/** Keys starting with 'me' hold private data and are cleared on sign-out. */
const keys = {
  places: ['places'] as const,
  listings: (filters: Filters) => ['listings', filters] as const,
  listing: (id: string) => ['listing', id] as const,
  saved: (userId: string | null) => ['me', userId, 'saved'] as const,
  requests: (userId: string | null) => ['me', userId, 'requests'] as const,
  profile: (userId: string | null) => ['me', userId, 'profile'] as const,
  swapHomes: (userId: string | null) => ['me', userId, 'swap-homes'] as const,
  swapHome: (id: string) => ['me', 'swap-home', id] as const,
  mySwapHome: (userId: string | null) => ['me', userId, 'my-swap-home'] as const,
  swapNote: (userId: string | null) => ['me', userId, 'swap-note'] as const,
  homesToCheck: (userId: string | null) => ['me', userId, 'homes-to-check'] as const,
  homeToCheck: (id: string) => ['me', 'home-to-check', id] as const,
  reports: (userId: string | null) => ['me', userId, 'reports'] as const,
  swapProposals: (userId: string | null) => ['me', userId, 'swap-proposals'] as const,
};

const DAY = 86_400_000;

/** The cities and their areas. They rarely change, so they are asked for once a day at most. */
export function usePlaces() {
  const { data, isError, refetch } = useQuery({
    queryKey: keys.places,
    queryFn: () => api.getPlaces(),
    staleTime: DAY,
    gcTime: DAY,
  });
  const areas = data?.areas ?? [];
  const areaOf = (id: string | null | undefined) => areas.find((area) => area.id === id);
  return {
    cities: data?.cities ?? [],
    areas,
    areaOf,
    areaName: (id: string) => areaOf(id)?.name ?? nameFromId(id),
    isError,
    refetch,
  };
}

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

export function useMySwapNote(enabled: boolean) {
  const { userId } = useAuth();
  return useQuery({
    queryKey: keys.swapNote(userId),
    queryFn: () => api.getMySwapNote(),
    enabled: enabled && userId !== null,
  });
}

/** What is waiting for the team. Looks again every minute while an admin has the app open. */
export function useHomesToCheck() {
  const { userId } = useAuth();
  const { data: profile } = useProfile();
  return useQuery({
    queryKey: keys.homesToCheck(userId),
    queryFn: () => api.getHomesToCheck(),
    enabled: profile?.isAdmin === true,
    refetchInterval: 60_000,
  });
}

export function useReports() {
  const { userId } = useAuth();
  const { data: profile } = useProfile();
  return useQuery({
    queryKey: keys.reports(userId),
    queryFn: () => api.getReports(),
    enabled: profile?.isAdmin === true,
    refetchInterval: 60_000,
  });
}

export const useHomeToCheck = (id: string) =>
  useQuery({
    queryKey: keys.homeToCheck(id),
    queryFn: () => api.getHomeToCheck(id),
    // Always look at the newest version before deciding.
    refetchOnMount: 'always',
  });

/** Runs an action, then refreshes the signed-in person's data. */
export function useAction<Input, Output>(action: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['me'] }),
  });
}
