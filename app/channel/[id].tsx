import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import VideoCard from '@/components/VideoCard';
import { getChannel, getChannelVideos } from '@/api/youtube';
import { Channel, Video } from '@/types';
import { colors, spacing } from '@/theme';
import { formatViews } from '@/utils/format';

export default function ChannelScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [channel, setChannel] = useState<Channel | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const nextToken = useRef<string | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const [ch, page] = await Promise.all([
          getChannel(id),
          getChannelVideos(id),
        ]);
        if (!alive) return;
        setChannel(ch);
        setVideos(page.videos);
        nextToken.current = page.nextPageToken;
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  const loadMore = useCallback(async () => {
    if (loadingMore || loading || !nextToken.current) return;
    setLoadingMore(true);
    try {
      const { videos: more, nextPageToken } = await getChannelVideos(
        id,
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
  }, [id, loading, loadingMore]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={26} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle} numberOfLines={1}>
          {channel?.title ?? 'Kênh'}
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.text} size="large" />
        </View>
      ) : (
        <FlatList
          data={videos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <VideoCard video={item} />}
          ListHeaderComponent={
            channel ? (
              <View style={styles.header}>
                {!!channel.avatar && (
                  <Image source={{ uri: channel.avatar }} style={styles.avatar} />
                )}
                <Text style={styles.name}>{channel.title}</Text>
                <Text style={styles.meta}>
                  {formatViews(channel.subscriberCount).replace('lượt xem', 'người đăng ký')}
                  {channel.videoCount ? ` · ${channel.videoCount} video` : ''}
                </Text>
                {!!channel.description && (
                  <Text style={styles.desc} numberOfLines={3}>
                    {channel.description}
                  </Text>
                )}
              </View>
            ) : null
          }
          contentContainerStyle={{ paddingBottom: spacing.xl }}
          onEndReached={loadMore}
          onEndReachedThreshold={0.6}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={colors.text} style={{ marginVertical: spacing.lg }} />
            ) : null
          }
        />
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
  topTitle: { color: colors.text, fontSize: 18, fontWeight: '700', flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { alignItems: 'center', paddingVertical: spacing.xl, paddingHorizontal: spacing.lg },
  avatar: { width: 80, height: 80, borderRadius: 40, marginBottom: spacing.md },
  name: { color: colors.text, fontSize: 20, fontWeight: '800' },
  meta: { color: colors.textSecondary, fontSize: 13, marginTop: spacing.xs },
  desc: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: spacing.md,
    textAlign: 'center',
    lineHeight: 19,
  },
});
