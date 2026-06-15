import { useCallback, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePlayer } from '@/player/PlayerContext';
import { clearList, getList, ListKey } from '@/storage/library';
import { Video } from '@/types';
import { colors, spacing } from '@/theme';

const SECTIONS: { key: ListKey; label: string; icon: any }[] = [
  { key: 'history', label: 'Lịch sử', icon: 'time-outline' },
  { key: 'watchLater', label: 'Xem sau', icon: 'bookmark-outline' },
  { key: 'liked', label: 'Video đã thích', icon: 'heart-outline' },
  { key: 'saved', label: 'Đã lưu', icon: 'save-outline' },
];

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [data, setData] = useState<Record<ListKey, Video[]>>({
    history: [],
    watchLater: [],
    liked: [],
    saved: [],
  });

  const reload = useCallback(async () => {
    const [history, watchLater, liked, saved] = await Promise.all([
      getList('history'),
      getList('watchLater'),
      getList('liked'),
      getList('saved'),
    ]);
    setData({ history, watchLater, liked, saved });
  }, []);

  // Tải lại mỗi khi tab được focus (sau khi xem video xong quay lại)
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  const onClearHistory = async () => {
    await clearList('history');
    reload();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.lg }]}>
      <Text style={styles.heading}>Thư viện</Text>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }}>
        {/* Lối vào trình phát nhạc nền */}
        <Pressable style={styles.musicEntry} onPress={() => router.push('/music')}>
          <Ionicons name="musical-notes" size={24} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.musicTitle}>Nhạc của tôi</Text>
            <Text style={styles.musicSub}>Phát nền — tắt màn hình vẫn nghe</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </Pressable>

        {SECTIONS.map((section) => (
          <Section
            key={section.key}
            title={section.label}
            icon={section.icon}
            videos={data[section.key]}
            onClear={section.key === 'history' ? onClearHistory : undefined}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function Section({
  title,
  icon,
  videos,
  onClear,
}: {
  title: string;
  icon: any;
  videos: Video[];
  onClear?: () => void;
}) {
  const { open } = usePlayer();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon} size={20} color={colors.text} />
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={{ flex: 1 }} />
        {!!onClear && videos.length > 0 && (
          <Pressable onPress={onClear} hitSlop={8}>
            <Text style={styles.clear}>Xoá</Text>
          </Pressable>
        )}
      </View>

      {videos.length === 0 ? (
        <Text style={styles.empty}>Chưa có gì ở đây.</Text>
      ) : (
        <FlatList
          data={videos}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
          renderItem={({ item }) => (
            <Pressable style={styles.card} onPress={() => open(item)}>
              <Image source={{ uri: item.thumbnail }} style={styles.thumb} />
              <Text style={styles.cardTitle} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.cardChannel} numberOfLines={1}>
                {item.channelTitle}
              </Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  heading: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  musicEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 12,
  },
  musicTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  musicSub: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  section: { marginBottom: spacing.xl },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  clear: { color: colors.textSecondary, fontSize: 14, fontWeight: '600' },
  empty: { color: colors.textSecondary, fontSize: 13, paddingHorizontal: spacing.lg },
  card: { width: 200 },
  thumb: {
    width: 200,
    height: 112,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  cardTitle: { color: colors.text, fontSize: 14, fontWeight: '600', marginTop: spacing.sm },
  cardChannel: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
});
