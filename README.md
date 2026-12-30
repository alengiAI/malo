# Malo

A mobile marketplace for finding short stays and long-term rentals in Lilongwe.

The app is built with [Expo](https://docs.expo.dev) (React Native) and TypeScript, for Android first, with [Supabase](https://supabase.com/docs) as the backend.

## Planning

- `PLANNING.md`: product goal, scope, data model and decisions.
- `TASKS.md`: the MVP 1 task list, in phases. Work through it in order.

These two files are not in this repository yet, because it is public. Ask the project owner for them and place them in this folder.

## Run the app

You need Node.js 22 and either an Android phone with [Expo Go](https://expo.dev/go) or an Android emulator.

```bash
npm install
cp .env.example .env
npm run android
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

The app opens with the placeholder values, but nothing can be saved or loaded until a real Supabase project is connected.

## Checks

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
```

`npm run format` fixes formatting.

## Where things are

| Path             | Contents                                                      |
| ---------------- | ------------------------------------------------------------- |
| `src/app`        | Screens and navigation (Expo Router; each file is a screen)   |
| `src/components` | Shared components                                             |
| `src/theme`      | Design tokens: colors, status colors, type, spacing and radii |
| `src/strings`    | All text shown in the app, ready for Chichewa later           |
| `src/config`     | Environment settings                                          |
| `src/lib`        | Supabase client                                               |
| `src/__tests__`  | Tests                                                         |

Styling uses [NativeWind](https://www.nativewind.dev). Use the token class names, such as `bg-surface` or `text-title`, instead of raw values.
