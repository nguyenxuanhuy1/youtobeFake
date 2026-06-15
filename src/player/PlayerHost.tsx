import { useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import VideoSurface from '@/player/VideoSurface';
import WatchDetails from '@/player/WatchDetails';
import { usePlayer } from '@/player/PlayerContext';
import { colors } from '@/theme';

const MARGIN = 8;
const TAB_BAR = 49;

export default function PlayerHost() {
  const { video, expanded, minimize, expand, close } = usePlayer();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const expandedH = (width * 9) / 16;
  const miniW = width * 0.56;
  const miniH = (miniW * 9) / 16;
  const miniLx = width - miniW - MARGIN;
  const miniLy = height - miniH - TAB_BAR - insets.bottom - MARGIN;

  const progress = useSharedValue(1); // 1 = mở to, 0 = mini

  useEffect(() => {
    progress.value = withTiming(expanded ? 1 : 0, { duration: 240 });
  }, [expanded, progress]);

  // Vuốt xuống trên trình phát để thu nhỏ (chỉ khi đang mở to)
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(expanded)
        .activeOffsetY([-20, 20])
        .onUpdate((e) => {
          const p = 1 - Math.min(Math.max(e.translationY, 0), height) / (height * 0.5);
          progress.value = Math.min(Math.max(p, 0), 1);
        })
        .onEnd((e) => {
          if (e.translationY > 120 || e.velocityY > 800) {
            progress.value = withTiming(0, { duration: 200 });
            runOnJS(minimize)();
          } else {
            progress.value = withTiming(1, { duration: 200 });
          }
        }),
    [expanded, height, minimize, progress]
  );

  const playerBoxStyle = useAnimatedStyle(() => {
    const s = interpolate(progress.value, [0, 1], [miniW / width, 1]);
    const lx = interpolate(progress.value, [0, 1], [miniLx, 0]);
    const ly = interpolate(progress.value, [0, 1], [miniLy, insets.top]);
    // scale quanh tâm -> bù translate để neo về đúng góc trên-trái mong muốn
    const tx = lx + (s * width) / 2 - width / 2;
    const ty = ly + (s * expandedH) / 2 - (insets.top + expandedH / 2);
    return { transform: [{ translateX: tx }, { translateY: ty }, { scale: s }] };
  });

  const bgStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const detailsStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const miniCtrlStyle = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));

  if (!video) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Nền đen full màn khi mở to */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }, bgStyle]}
        pointerEvents="none"
      />

      {/* Nội dung chi tiết (dưới trình phát) */}
      <Animated.View
        style={[
          styles.details,
          { top: insets.top + expandedH, backgroundColor: colors.background },
          detailsStyle,
        ]}
        pointerEvents={expanded ? 'auto' : 'none'}
      >
        <WatchDetails id={video.id} onExpandChannel={minimize} />
      </Animated.View>

      {/* Hộp trình phát — luôn cùng 1 instance, chỉ đổi vị trí/tỉ lệ */}
      <GestureDetector gesture={pan}>
        <Animated.View
          style={[
            styles.playerBox,
            { top: insets.top, width, height: expandedH },
            playerBoxStyle,
          ]}
          pointerEvents={expanded ? 'auto' : 'none'}
        >
          <VideoSurface videoId={video.id} width={width} height={expandedH} />
        </Animated.View>
      </GestureDetector>

      {/* Lớp điều khiển mini: chạm để mở to, nút X để đóng */}
      <Animated.View
        style={[
          styles.miniCtrl,
          { left: miniLx, top: miniLy, width: miniW, height: miniH },
          miniCtrlStyle,
        ]}
        pointerEvents={expanded ? 'none' : 'auto'}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={expand} />
        <Pressable style={styles.closeBtn} onPress={close} hitSlop={8}>
          <Ionicons name="close" size={18} color="#fff" />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  details: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  playerBox: { position: 'absolute', left: 0, backgroundColor: '#000' },
  miniCtrl: { position: 'absolute' },
  closeBtn: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 12,
    padding: 2,
  },
});
