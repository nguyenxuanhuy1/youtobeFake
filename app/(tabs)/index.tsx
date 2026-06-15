import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Header from '@/components/Header';
import VideoCard from '@/components/VideoCard';
import { getTrending, searchVideos } from '@/api/youtube';
import { Video } from '@/types';
import { colors, spacing } from '@/theme';

type Chip =
  | { label: string; mode: 'trending' }
  | { label: string; mode: 'category'; categoryId: string }
  | { label: string; mode: 'search'; q: string };

const CHIPS: Chip[] = [
  { label: 'Tất cả', mode: 'trending' },
  { label: 'Âm nhạc', mode: 'category', categoryId: '10' },
  { label: 'Trò chơi', mode: 'category', categoryId: '20' },
  { label: 'Tin tức', mode: 'search', q: 'tin tức mới nhất' },
  { label: 'Thể thao', mode: 'search', q: 'thể thao' },
  { label: 'Học tập', mode: 'search', q: 'học lập trình' },
  { label: 'Phim', mode: 'search', q: 'phim hay' },
];

function fetchPage(chip: Chip, pageToken?: string) {
  if (chip.mode === 'trending') return getTrending(pageToken);
  if (chip.mode === 'category') return getTrending(pageToken, chip.categoryId);
  return searchVideos(chip.q, pageToken);
}

export default function HomeScreen() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeChip, setActiveChip] = useState(0);
  const nextToken = useRef<string | undefined>(undefined);

  const load = useCallback(async (chipIndex: number) => {
    setLoading(true);
    setError(null);
    try {
      const { videos, nextPageToken } = await fetchPage(CHIPS[chipIndex]);
      setVideos(videos);
      nextToken.current = nextPageToken;
    } catch (e: any) {
      setError(e.message ?? 'Không tải được dữ liệu.');
      setVideos([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(activeChip);
  }, [activeChip, load]);

  const loadMore = useCallback(async () => {
    if (loadingMore || loading || !nextToken.current) return;
    setLoadingMore(true);
    try {
      const { videos: more, nextPageToken } = await fetchPage(
        CHIPS[activeChip],
        nextToken.current
      );
      setVideos((prev) => {
        const seen = new Set(prev.map((v) => v.id));
        return [...prev, ...more.filter((v) => !seen.has(v.id))];
      });
      nextToken.current = nextPageToken;
    } catch {
      nextToken.current = undefined;
    } finally {
      setLoadingMore(false);
    }
  }, [activeChip, loading, loadingMore]);

  const onRefresh = () => {
    setRefreshing(true);
    load(activeChip);
  };

  return (
    <View style={styles.container}>
      <Header />

      <View style={styles.chipsRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {CHIPS.map((chip, i) => (
            <Pressable
              key={chip.label}
              onPress={() => setActiveChip(i)}
              style={[styles.chip, activeChip === i && styles.chipActive]}
            >
              <Text style={[styles.chipText, activeChip === i && styles.chipTextActive]}>
                {chip.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.text} size="large" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retry} onPress={() => load(activeChip)}>
            <Text style={styles.retryText}>Thử lại</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={videos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <VideoCard video={item} />}
          contentContainerStyle={{ paddingVertical: spacing.sm }}
          onEndReached={loadMore}
          onEndReachedThreshold={0.6}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={colors.text} style={{ marginVertical: spacing.lg }} />
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.text}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  chipsRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  chip: {
    backgroundColor: colors.chipBg,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: spacing.md,
  },
  chipActive: { backgroundColor: colors.chipActiveBg },
  chipText: { color: colors.text, fontSize: 14, fontWeight: '500' },
  chipTextActive: { color: colors.chipActiveText },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  errorText: { color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg },
  retry: {
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: 24,
  },
  retryText: { color: colors.text, fontWeight: '600' },
});
