# Malo

A mobile marketplace for finding short stays and long-term rentals in Lilongwe.

The app is built with [Expo](https://docs.expo.dev) (React Native) and TypeScript, for Android and iOS, with [Supabase](https://supabase.com/docs) as the backend.

## Planning

- [PLANNING.md](PLANNING.md): product goal, scope, data model and decisions.
- [TASKS.md](TASKS.md): the MVP 1 task list, in phases. Work through it in order.

## Run the app

You need Node.js 22 and one of: a phone with [Expo Go](https://expo.dev/go), an Android emulator, or an iOS simulator (Mac only).

```bash
npm install
cp .env.example .env
npm run android   # or: npm run ios
```

To use a phone, run `npm start` and scan the QR code with Expo Go.

## Settings

Settings live in `.env`, which Git ignores. `.env.example` explains each one.

| Setting                                | Used for                          |
| -------------------------------------- | --------------------------------- |
| `EXPO_PUBLIC_SUPABASE_URL`             | Database and authentication       |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Database and authentication       |
| `EXPO_PUBLIC_LISTING_MEDIA_BUCKET`     | Storage bucket for listing photos |
| `EXPO_PUBLIC_APP_URL`                  | Base address used in shared links |

Every `EXPO_PUBLIC_` value is built into the app and is readable by anyone who installs it. Never put a Supabase secret or `service_role` key there. Access is controlled by Row Level Security in the database.

With the placeholder values, the app shows sample listings and keeps everything in memory. Follow [supabase/README.md](supabase/README.md) to connect a real project.

## Checks

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:db
```

`npm test` runs every app test twice, once as iOS and once as Android. `npm run test:db` runs the database migration in memory and checks the access rules. `npm run format` fixes formatting.

## Where things are

| Path                       | Contents                                                                    |
| -------------------------- | --------------------------------------------------------------------------- |
| `src/app`                  | Screens and navigation (Expo Router; each file is a screen)                 |
| `src/components`           | Shared components                                                           |
| `src/data`                 | Listing types, sample data, and the Supabase and sample versions of the API |
| `src/hooks`, `src/context` | Loading data, the signed-in person and the current filters                  |
| `src/lib`                  | Prices, dates, phone numbers and the Supabase client                        |
| `src/theme`                | Design tokens: colors, status colors, fonts, type, spacing and radii        |
| `src/strings`              | All text shown in the app, ready for Chichewa later                         |
| `supabase`                 | Database migrations, access tests and setup steps                           |

Styling uses [NativeWind](https://www.nativewind.dev). Use the token class names, such as `bg-surface` or `text-title`, instead of raw values.
