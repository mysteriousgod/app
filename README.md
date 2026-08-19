# My App

A React Native mobile app built with Expo SDK 57, ready for Android builds and web development.

## Tech Stack

- **Framework**: React Native with Expo SDK 57
- **Language**: TypeScript
- **Routing**: expo-router (file-based routing)
- **Platforms**: Android, iOS, Web

## Project Structure

```
app/
├── app/                 # File-based routing (expo-router)
│   ├── _layout.tsx      # Root layout with stack navigation
│   └── (tabs)/          # Tab group
│       ├── _layout.tsx  # Tab navigator
│       ├── index.tsx    # Home screen (default route)
│       └── settings.tsx # Settings screen
├── src/
│   ├── components/      # Reusable UI components
│   │   ├── atoms/       # Basic building blocks (Button, Text, etc.)
│   │   └── molecules/   # Compound components
│   ├── theme/           # Colors, spacing, typography tokens
│   ├── types/           # TypeScript type definitions
│   ├── hooks/           # Custom React hooks
│   ├── store/           # State management
│   └── utils/           # Utility functions
├── assets/              # Images, fonts, etc.
├── index.ts             # Entry point (expo-router)
├── app.json             # Expo configuration
└── tsconfig.json        # TypeScript configuration
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Expo Go app (for testing on device) or Android Studio (for building)

### Installation

```bash
cd app
npm install
```

### Development

```bash
# Start Expo dev server (choose platform when prompted)
npm start

# Run on Android emulator/device
npm run android

# Run on web browser (http://localhost:8082)
npm run web
```

### Build for Android

```bash
# Using EAS Build (recommended)
npx eas build --platform android

# Or build locally with Expo Dev Client
npx expo run:android
```

### Build for Web

```bash
# Build static web app
npx expo export --platform web

# Serve the built web app
npx serve dist
```

## Routing (expo-router)

Routes are file-based:

- `app/index.tsx` → `/` (home)
- `app/(tabs)/settings.tsx` → `/settings`
- `app/(tabs)/_layout.tsx` → Tab navigator
- `app/_layout.tsx` → Root stack navigator

To add a new screen, create a file in `app/`:

```
app/profile.tsx    → /profile
app/(tabs)/about.tsx → /about (with tabs)
```

## Customization

- **App name & icons**: Edit `app.json` and replace files in `assets/`
- **Colors**: Modify `src/theme/colors.ts`
- **Typography**: Modify `src/theme/typography.ts`
- **Navigation**: Edit `app/_layout.tsx` and `app/(tabs)/_layout.tsx`
- **Screens**: Edit files in `app/`
- **Platform-specific code**: Use `src/utils/platform.ts` (`isWeb`, `isAndroid`, `isIOS`)


