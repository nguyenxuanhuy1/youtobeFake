import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { useEvent } from 'expo';
import type { VideoPlayer } from 'expo-video';
import { colors } from '@/theme';

/** giây -> "m:ss" hoặc "h:mm:ss" */
function fmt(sec: number) {
  if (!sec || isNaN(sec) || sec < 0) return '0:00';
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(ss)}` : `${m}:${pad(ss)}`;
}

/**
 * Thanh điều khiển TỰ DỰNG cho expo-video (thay nativeControls):
 * play/pause, thanh tua kéo được, thời gian, nút fullscreen góc DƯỚI-PHẢI (như YouTube).
 */
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export default function VideoControls({
  player,
  isFullscreen,
  onToggleFullscreen,
  speed,
  onSelectSpeed,
}: {
  player: VideoPlayer;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  speed: number;
  onSelectSpeed: (s: number) => void;
}) {
  const [visible, setVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [trackW, setTrackW] = useState(0);
  const [seeking, setSeeking] = useState(false); // đang kéo
  const [seekTime, setSeekTime] = useState(0); // vị trí đang kéo / vừa thả
  const [pending, setPending] = useState<number | null>(null); // chờ video nhảy tới
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const playing =
    useEvent(player, 'playingChange', { isPlaying: player.playing } as any)?.isPlaying ?? false;
  const tu = useEvent(player, 'timeUpdate', { currentTime: 0 } as any);
  const currentTime = (tu as any)?.currentTime ?? 0;
  const st = useEvent(player, 'statusChange', { status: player.status } as any);
  const buffering = (st as any)?.status === 'loading';

  const duration = player.duration || 0;
  // Đang kéo -> hiện vị trí kéo; vừa thả & chờ -> giữ ở đích; còn lại -> vị trí thật.
  const shownTime = seeking ? seekTime : pending != null ? pending : currentTime;
  const progress = duration > 0 ? Math.min(Math.max(shownTime / duration, 0), 1) : 0;

  // Khi video đã nhảy tới gần đích -> bỏ trạng thái chờ (thanh tua hết "giữ").
  useEffect(() => {
    if (pending != null && Math.abs(currentTime - pending) < 1.2) {
      setPending(null);
      if (pendingTimer.current) clearTimeout(pendingTimer.current);
    }
  }, [currentTime, pending]);

  const scheduleHide = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setVisible(false), 3500);
  };
  useEffect(() => {
    scheduleHide();
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      if (pendingTimer.current) clearTimeout(pendingTimer.current);
    };
  }, []);

  const show = () => {
    setVisible(true);
    scheduleHide();
  };

  const togglePlay = () => {
    if (player.playing) player.pause();
    else player.play();
    show();
  };

  const xToTime = (x: number) =>
    duration > 0 && trackW > 0 ? Math.max(0, Math.min(x / trackW, 1)) * duration : 0;

  const previewSeek = (x: number) => setSeekTime(xToTime(x));
  const commitSeek = (x: number) => {
    const t = xToTime(x);
    player.currentTime = t; // ra lệnh tua
    setSeekTime(t);
    setSeeking(false);
    setPending(t); // giữ thanh tua ở đích cho tới khi video nhảy tới
    // phòng trường hợp video không bao giờ khớp -> tự bỏ chờ sau 6s
    if (pendingTimer.current) clearTimeout(pendingTimer.current);
    pendingTimer.current = setTimeout(() => setPending(null), 6000);
    show();
  };

  const pan = Gesture.Pan()
    .onBegin((e) => {
      runOnJS(setSeeking)(true);
      runOnJS(previewSeek)(e.x);
    })
    .onUpdate((e) => runOnJS(previewSeek)(e.x))
    .onEnd((e) => runOnJS(commitSeek)(e.x));

  // Chạm 1 điểm bất kỳ trên thanh -> tua thẳng tới đó (Pan không bắt cú chạm-nhả nhanh).
  const tap = Gesture.Tap()
    .maxDuration(300)
    .onEnd((e) => runOnJS(commitSeek)(e.x));

  const seekGesture = Gesture.Race(pan, tap);

  const showSpinner = buffering || pending != null;

  return (
    <Pressable style={StyleSheet.absoluteFill} onPress={() => (visible ? setVisible(false) : show())}>
      {/* Spinner buffer/đang tua (luôn hiện khi cần, kể cả lúc controls ẩn) */}
      {showSpinner && (
        <View style={styles.center} pointerEvents="none">
          <ActivityIndicator size="large" color="#fff" />
        </View>
      )}

      {visible && (
        <View style={[StyleSheet.absoluteFill, styles.scrim]}>
          {/* Play / Pause ở giữa (ẩn khi đang buffer để nhường spinner) */}
          {!showSpinner && (
            <View style={styles.center} pointerEvents="box-none">
              <Pressable onPress={togglePlay} hitSlop={20} style={styles.playBtn}>
                <Ionicons name={playing ? 'pause' : 'play'} size={40} color="#fff" />
              </Pressable>
            </View>
          )}

          {/* Thanh dưới: thời gian + tua + nút fullscreen */}
          <View style={styles.bottomBar} pointerEvents="box-none">
            <Text style={styles.time}>{fmt(shownTime)}</Text>

            <GestureDetector gesture={seekGesture}>
              <View style={styles.trackTouch} onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: progress * trackW }]} />
                  <View style={[styles.thumb, { left: progress * trackW - 7 }]} />
                </View>
              </View>
            </GestureDetector>

            <Text style={styles.time}>{fmt(duration)}</Text>

            <Pressable
              onPress={() => {
                if (hideTimer.current) clearTimeout(hideTimer.current);
                setSettingsOpen(true);
              }}
              hitSlop={10}
              style={styles.fsBtn}
            >
              <Ionicons name="settings-outline" size={19} color="#fff" />
            </Pressable>

            <Pressable onPress={onToggleFullscreen} hitSlop={10} style={styles.fsBtn}>
              <Ionicons name={isFullscreen ? 'contract' : 'expand'} size={20} color="#fff" />
            </Pressable>
          </View>
        </View>
      )}

      {/* Menu cài đặt: tốc độ + chất lượng */}
      {settingsOpen && (
        <Pressable style={styles.settingsBackdrop} onPress={() => { setSettingsOpen(false); show(); }}>
          <Pressable style={styles.settingsPanel} onPress={() => {}}>
            <Text style={styles.sectionLabel}>Tốc độ phát</Text>
            <View style={styles.chipRow}>
              {SPEEDS.map((s) => (
                <Pressable
                  key={s}
                  style={[styles.chip, speed === s && styles.chipActive]}
                  onPress={() => {
                    onSelectSpeed(s);
                    setSettingsOpen(false);
                    show();
                  }}
                >
                  <Text style={[styles.chipText, speed === s && styles.chipTextActive]}>
                    {s === 1 ? 'Chuẩn' : `${s}x`}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrim: { backgroundColor: 'rgba(0,0,0,0.25)' },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  playBtn: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 36,
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 6,
    gap: 8,
  },
  time: { color: '#fff', fontSize: 12, fontVariant: ['tabular-nums'], minWidth: 38, textAlign: 'center' },
  trackTouch: { flex: 1, height: 28, justifyContent: 'center' },
  track: { height: 3, backgroundColor: 'rgba(255,255,255,0.35)', borderRadius: 2 },
  fill: { position: 'absolute', height: 3, backgroundColor: colors.primary, borderRadius: 2 },
  thumb: {
    position: 'absolute',
    top: -5.5,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.primary,
  },
  fsBtn: { padding: 4 },
  settingsBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  settingsPanel: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    width: '100%',
    maxWidth: 380,
  },
  sectionLabel: { color: colors.text, fontSize: 14, fontWeight: '700', marginBottom: 8, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: colors.surfaceAlt,
  },
  chipActive: { backgroundColor: colors.text },
  chipText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: colors.background },
});
