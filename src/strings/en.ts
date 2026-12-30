/** All text shown in the app, kept together so Chichewa can be added later. */
export const strings = {
  tabs: { home: 'Home', saved: 'Saved', requests: 'Requests', profile: 'Profile' },
  home: {
    title: 'Find a place in Lilongwe',
    stayTitle: 'Stay',
    stayBody: 'Short stays by the night, week or month.',
    rentTitle: 'Rent',
    rentBody: 'Long-term homes, with the full move-in cost shown.',
    comingSoon: 'Coming soon',
  },
  saved: { title: 'Saved', body: 'Listings you save will appear here.' },
  requests: { title: 'Requests', body: 'Your bookings and viewing requests will appear here.' },
  profile: { title: 'Profile', body: 'Your account details will appear here.' },
} as const;
