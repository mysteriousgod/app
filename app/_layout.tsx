import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RepeaterProvider } from '../src/context/RepeaterContext';
import { colors } from '../src/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <RepeaterProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="upload"
            options={{
              presentation: 'modal',
              headerShown: true,
              title: 'Choose Sound',
              headerStyle: {
                backgroundColor: colors.backgroundSecondary,
              },
              headerTintColor: colors.textPrimary,
              headerTitleStyle: {
                fontWeight: '700',
                fontSize: 17,
              },
              headerShadowVisible: false,
            }}
          />
        </Stack>
        <StatusBar style="dark" />
      </RepeaterProvider>
    </SafeAreaProvider>
  );
}
