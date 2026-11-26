# SubTrack

A simple mobile app for keeping track of your subscriptions and getting a reminder before each renewal.
Built with Expo (React Native) and TypeScript for iOS and Android. All data stays on the phone.

## Features

- **Add, edit and delete subscriptions**: name, price, billing cycle (weekly, monthly or yearly), next renewal date, category, color, cancellation link and note.
- **Upcoming list**: active subscriptions sorted by next renewal, with category filters.
- **Renewal reminders**: a local notification at 9:00 the day before each renewal.
- **Free trials**: flag a subscription as a trial to get a "trial ends tomorrow" reminder.
- **Automatic roll-forward**: after a renewal date passes, it moves forward by one billing cycle. Monthly dates keep their original day, so the 31st becomes Feb 28 and then Mar 31.
- **Archive**: keep cancelled or paused subscriptions without reminders, and restore them later.
- **Currency**: choose a display currency in Settings. Amounts are not converted.
- **Export**: share a JSON backup or a CSV spreadsheet through the system share sheet.
- **Light and dark mode**: follows the phone's setting.

## Run it

```bash
npm install
npx expo start
```

Then scan the QR code with the **Expo Go** app on your phone, or press `a` for an Android emulator or `i` for the iOS simulator.

To preview it in a browser instead, run `npx expo start --web`. Reminders don't work on web, and the date is typed as YYYY-MM-DD.

> On Android, local reminders may need a development build (`npx expo run:android`) instead of Expo Go.

## Checks

```bash
npm run typecheck   # TypeScript
npm test            # date logic tests (Node's built-in test runner)
```

## Project layout

```
src/
  app/                    Expo Router screens
    _layout.tsx           root stack, theme and data provider
    (tabs)/index.tsx      Upcoming list
    (tabs)/settings.tsx   reminders, currency, export, archived subscriptions
    sub/[id].tsx          add/edit form ("/sub/new" creates one)
  components/             shared UI (rows, chips, buttons, date field)
  lib/
    types.ts              data model
    dates.ts              renewal date logic (pure, tested in dates.test.ts)
    store.tsx             app state, persistence and reminder syncing
    notifications.ts      reminder scheduling
    storage.ts            AsyncStorage load/save
    currency.ts, export.ts, theme.ts
```

## How reminders work

Whenever data changes, or the app returns to the foreground, all scheduled notifications are cleared and rebuilt.
Up to 3 upcoming renewals are scheduled per subscription, with at most 60 in total because of the iOS limit.
If the app isn't opened for a long time, reminders beyond those already scheduled won't fire until it is opened again.
