import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as ScreenOrientation from 'expo-screen-orientation';
import { PlayerProvider } from '@/player/PlayerContext';
import PlayerHost from '@/player/PlayerHost';
import { MusicProvider } from '@/music/MusicContext';
import { colors } from '@/theme';

export default function RootLayout() {
  // Mặc định khoá màn hình dọc; chỉ video fullscreen mới xoay ngang
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <MusicProvider>
          <PlayerProvider>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="channel/[id]" options={{ animation: 'slide_from_right' }} />
              <Stack.Screen name="music" options={{ animation: 'slide_from_right' }} />
            </Stack>
            {/* Trình phát nổi trên mọi màn hình (mini-player) */}
            <PlayerHost />
          </PlayerProvider>
        </MusicProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
