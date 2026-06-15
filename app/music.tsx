import { useState } from 'react';
import {
  FlatList,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useMusic } from '@/music/MusicContext';
import { colors, spacing } from '@/theme';

function fmt(sec: number) {
  if (!sec || isNaN(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function MusicScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    tracks,
    currentId,
    playing,
    currentTime,
    duration,
    playTrack,
    toggle,
    next,
    prev,
    seekTo,
    addTracks,
    removeTrack,
  } = useMusic();

  const [barWidth, setBarWidth] = useState(0);
  const current = tracks.find((t) => t.id === currentId);

  const pickAudio = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: 'audio/*',
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (res.canceled) return;

    const dir = FileSystem.documentDirectory + 'music/';
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});

    const items: { uri: string; name: string }[] = [];
    for (const asset of res.assets) {
      const name = asset.name ?? 'audio';
      const dest = dir + Date.now() + '_' + name.replace(/[^\w.\-]/g, '_');
      try {
        await FileSystem.copyAsync({ from: asset.uri, to: dest });
        items.push({ uri: dest, name });
      } catch {
        // nếu copy lỗi thì dùng tạm uri gốc
        items.push({ uri: asset.uri, name });
      }
    }
    if (items.length) addTracks(items);
  };

  const onSeekPress = (e: any) => {
    if (!barWidth || !duration) return;
    const x = e.nativeEvent.locationX;
    seekTo((x / barWidth) * duration);
  };

  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={26} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Nhạc của tôi</Text>
        <Pressable onPress={pickAudio} hitSlop={12}>
          <Ionicons name="add-circle" size={28} color={colors.primary} />
        </Pressable>
      </View>

      {tracks.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="musical-notes-outline" size={64} color={colors.border} />
          <Text style={styles.emptyText}>Chưa có bài nào</Text>
          <Pressable style={styles.addBtn} onPress={pickAudio}>
            <Ionicons name="add" size={20} color={colors.background} />
            <Text style={styles.addBtnText}>Thêm nhạc</Text>
          </Pressable>
          <Text style={styles.hint}>
            Tắt màn hình điện thoại nhạc vẫn phát nền.
          </Text>
        </View>
      ) : (
        <FlatList
          data={tracks}
          keyExtractor={(t) => t.id}
          contentContainerStyle={{ paddingBottom: current ? 110 : spacing.xl }}
          renderItem={({ item }) => {
            const active = item.id === currentId;
            return (
              <Pressable style={styles.row} onPress={() => playTrack(item)}>
                <Ionicons
                  name={active && playing ? 'volume-high' : 'musical-note'}
                  size={22}
                  color={active ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={[styles.trackName, active && { color: colors.primary }]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                <Pressable onPress={() => removeTrack(item.id)} hitSlop={10}>
                  <Ionicons name="trash-outline" size={20} color={colors.textSecondary} />
                </Pressable>
              </Pressable>
            );
          }}
        />
      )}

      {/* Thanh phát dưới cùng */}
      {current && (
        <View style={[styles.player, { paddingBottom: insets.bottom + spacing.sm }]}>
          <Pressable style={styles.progressTrack} onPress={onSeekPress} onLayout={(e: LayoutChangeEvent) => setBarWidth(e.nativeEvent.layout.width)}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </Pressable>

          <View style={styles.playerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.playerTitle} numberOfLines={1}>
                {current.name}
              </Text>
              <Text style={styles.playerTime}>
                {fmt(currentTime)} / {fmt(duration)}
              </Text>
            </View>
            <Pressable onPress={prev} hitSlop={10}>
              <Ionicons name="play-skip-back" size={26} color={colors.text} />
            </Pressable>
            <Pressable onPress={toggle} hitSlop={10} style={styles.playBtn}>
              <Ionicons name={playing ? 'pause' : 'play'} size={26} color={colors.background} />
            </Pressable>
            <Pressable onPress={next} hitSlop={10}>
              <Ionicons name="play-skip-forward" size={26} color={colors.text} />
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  title: { color: colors.text, fontSize: 20, fontWeight: '800', flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  emptyText: { color: colors.textSecondary, fontSize: 16 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.text,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 24,
    marginTop: spacing.sm,
  },
  addBtnText: { color: colors.background, fontWeight: '700', fontSize: 15 },
  hint: { color: colors.textSecondary, fontSize: 12, marginTop: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  trackName: { flex: 1, color: colors.text, fontSize: 15 },
  player: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  progressTrack: {
    height: 4,
    backgroundColor: colors.border,
    marginHorizontal: spacing.lg,
    borderRadius: 2,
    marginBottom: spacing.md,
  },
  progressFill: { height: 4, backgroundColor: colors.primary, borderRadius: 2 },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  playerTitle: { color: colors.text, fontSize: 14, fontWeight: '600' },
  playerTime: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  playBtn: {
    backgroundColor: colors.text,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
