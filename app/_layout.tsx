import '@/src/platform/bootLanguage';
import { BalooBhaijaan2_600SemiBold, BalooBhaijaan2_800ExtraBold } from '@expo-google-fonts/baloo-bhaijaan-2';
import { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo } from 'react';
import { createUsageSource } from '@/src/platform';
import { createAppHooks } from '@/src/platform/appHooks';
import { platformEnv } from '@/src/platform/env';
import { createStoreCapture } from '@/src/platform/mock/storeCapture';
import { createMmkvStore } from '@/src/platform/mmkvStore';
import { AppProvider } from '@/src/state/AppProvider';
import { colors } from '@/src/ui/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded] = useFonts({
    BalooBhaijaan2_600SemiBold, BalooBhaijaan2_800ExtraBold,
    IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold,
  });
  useEffect(() => { if (loaded) SplashScreen.hideAsync(); }, [loaded]);
  const { source, store, hooks } = useMemo(() => {
    const capture = createStoreCapture(platformEnv());
    return capture ? { ...capture, hooks: undefined } : { source: createUsageSource(), store: createMmkvStore(), hooks: createAppHooks() };
  }, []);
  if (!loaded) return null;
  return (
    <AppProvider source={source} store={store} hooks={hooks}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="heal" options={{
          presentation: 'formSheet', sheetAllowedDetents: [0.76, 1], sheetGrabberVisible: true,
          sheetCornerRadius: 28, contentStyle: { backgroundColor: colors.bg },
        }} />
        <Stack.Screen name="break" options={{ presentation: 'modal' }} />
        <Stack.Screen name="share-day" options={{ presentation: 'modal' }} />
        <Stack.Screen name="sources" options={{ presentation: 'modal' }} />
        <Stack.Screen name="game/[id]" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
      </Stack>
    </AppProvider>
  );
}
