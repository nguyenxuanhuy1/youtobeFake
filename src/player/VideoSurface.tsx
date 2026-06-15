import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useVideoPlayer, VideoView } from 'expo-video';
import VideoControls from '@/player/VideoControls';
import { resetInstances, resolveStream } from '@/api/stream';
import { colors, spacing } from '@/theme';

type Fit = 'contain' | 'cover';

/**
 * Bề mặt phát video — player gốc (expo-video), KHÔNG iframe, KHÔNG quảng cáo.
 * Có: thanh điều khiển tự dựng, fullscreen + pinch zoom, đổi TỐC ĐỘ và CHẤT LƯỢNG.
 */
export default function VideoSurface({
  videoId,
  width,
  height,
}: {
  videoId: string;
  width: number;
  height: number;
}) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [fit, setFit] = useState<Fit>('cover');
  const [speed, setSpeed] = useState(1);

  // ref để luồng tải dùng giá trị mới nhất mà không phải là dependency.
  const speedRef = useRef(speed);
  speedRef.current = speed;

  const player = useVideoPlayer(null, (p) => {
    p.loop = false;
    p.staysActiveInBackground = true;
    p.timeUpdateEventInterval = 0.5;
  });

  const applyAndPlay = (url: string, resumeAt?: number) => {
    player.replace(url);
    player.play();
    player.playbackRate = speedRef.current;
    if (resumeAt && resumeAt > 0) player.currentTime = resumeAt;
  };

  // Tải video khi đổi videoId / bấm "Thử lại" (bắt đầu từ đầu).
  useEffect(() => {
    let alive = true;
    setStatus('loading');
    player.replace(null); // xoá video cũ ngay
    (async () => {
      const s = await resolveStream(videoId);
      if (!alive) return;
      if (s) {
        applyAndPlay(s.url);
        setStatus('ready');
      } else {
        setStatus('error');
      }
    })();
    return () => {
      alive = false;
    };
  }, [videoId, attempt]);

  const retry = () => {
    resetInstances();
    setAttempt((a) => a + 1);
  };

  const changeSpeed = (s: number) => {
    setSpeed(s);
    speedRef.current = s;
    player.playbackRate = s;
  };

  const openFullscreen = async () => {
    setFullscreen(true);
    await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
  };
  const closeFullscreen = async () => {
    await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    setFit('cover');
    setFullscreen(false);
  };

  const pinch = Gesture.Pinch().onUpdate((e) => {
    if (e.scale > 1.15) runOnJS(setFit)('cover');
    else if (e.scale < 0.85) runOnJS(setFit)('contain');
  });

  if (status === 'error') {
    return (
      <View style={[{ width, height }, styles.center, { backgroundColor: '#000' }]}>
        <Ionicons name="cloud-offline-outline" size={34} color={colors.textSecondary} />
        <Text style={styles.errText}>
          Không tải được luồng video.{'\n'}Server đang bận hoặc bị chặn.
        </Text>
        <Pressable style={styles.retry} onPress={retry}>
          <Ionicons name="refresh" size={16} color={colors.background} />
          <Text style={styles.retryText}>Thử lại</Text>
        </Pressable>
      </View>
    );
  }

  const controls = (isFs: boolean, onToggle: () => void) => (
    <VideoControls
      player={player}
      isFullscreen={isFs}
      onToggleFullscreen={onToggle}
      speed={speed}
      onSelectSpeed={changeSpeed}
    />
  );

  return (
    <View style={{ width, height, backgroundColor: '#000' }}>
      {!fullscreen && (
        <>
          <VideoView
            player={player}
            style={{ width, height }}
            contentFit={fit}
            fullscreenOptions={{ enable: false }}
            nativeControls={false}
          />
          {status === 'ready' && controls(false, openFullscreen)}
        </>
      )}

      {status === 'loading' && (
        <View style={[StyleSheet.absoluteFill, styles.loadingOverlay]}>
          <ActivityIndicator size="large" color={colors.text} />
        </View>
      )}

      <Modal
        visible={fullscreen}
        animationType="fade"
        supportedOrientations={['landscape', 'landscape-left', 'landscape-right']}
        onRequestClose={closeFullscreen}
      >
        <GestureHandlerRootView style={styles.fsRoot}>
          <GestureDetector gesture={pinch}>
            <View style={styles.fsRoot}>
              {fullscreen && (
                <>
                  <VideoView
                    player={player}
                    style={StyleSheet.absoluteFill}
                    contentFit={fit}
                    fullscreenOptions={{ enable: false }}
                    nativeControls={false}
                  />
                  {controls(true, closeFullscreen)}
                </>
              )}
            </View>
          </GestureDetector>
        </GestureHandlerRootView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  loadingOverlay: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#000' },
  errText: {
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    fontSize: 13,
    lineHeight: 19,
  },
  retry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.text,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    marginTop: spacing.md,
  },
  retryText: { color: colors.background, fontWeight: '700', fontSize: 14 },
  fsRoot: { flex: 1, backgroundColor: '#000' },
});
