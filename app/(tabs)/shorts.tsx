import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewToken,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ShortsPlayer from '@/components/ShortsPlayer';
import { getShorts } from '@/api/youtube';
import { Video } from '@/types';
import { colors, spacing } from '@/theme';

export default function ShortsScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [areaH, setAreaH] = useState(0); // chiều cao vùng hiển thị thật (trừ thanh tab)
  const nextToken = useRef<string | undefined>(undefined);

  const load = useCallback(async () => {
    try {
      setError(null);
      const { videos, nextPageToken } = await getShorts();
      setVideos(videos);
      nextToken.current = nextPageToken;
      if (videos[0]) setActiveId(videos[0].id);
    } catch (e: any) {
      setError(e.message ?? 'Không tải được Shorts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loadMore = useCallback(async () => {
    if (!nextToken.current) return;
    try {
      const { videos: more, nextPageToken } = await getShorts(nextToken.current);
      setVideos((prev) => {
        const seen = new Set(prev.map((v) => v.id));
        return [...prev, ...more.filter((v) => !seen.has(v.id))];
      });
      nextToken.current = nextPageToken;
    } catch {
      nextToken.current = undefined;
    }
  }, []);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const first = viewableItems[0]?.item as Video | undefined;
      if (first) setActiveId(first.id);
    }
  );
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 80 });

  const onLayout = (e: LayoutChangeEvent) => setAreaH(e.nativeEvent.layout.height);

  return (
    <View style={styles.fill} onLayout={onLayout}>
      {loading || areaH === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.text} size="large" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={videos}
          keyExtractor={(item) => item.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={areaH}
          decelerationRate="fast"
          onViewableItemsChanged={onViewableItemsChanged.current}
          viewabilityConfig={viewabilityConfig.current}
          onEndReached={loadMore}
          onEndReachedThreshold={1.5}
          getItemLayout={(_, index) => ({
            length: areaH,
            offset: areaH * index,
            index,
          })}
          renderItem={({ item }) => (
            <View style={{ width, height: areaH, backgroundColor: '#000' }}>
              {activeId === item.id ? (
                <ShortsPlayer key={item.id} videoId={item.id} width={width} height={areaH} />
              ) : (
                <Image
                  source={{ uri: item.thumbnail }}
                  style={styles.thumb}
                  resizeMode="cover"
                />
              )}

              <View style={[styles.overlay, { paddingBottom: spacing.lg }]} pointerEvents="none">
                <Text style={styles.title} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.channel} numberOfLines={1}>
                  @{item.channelTitle}
                </Text>
              </View>
            </View>
          )}
        />
      )}

      {/* Nhãn Shorts */}
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]} pointerEvents="none">
        <Text style={styles.shortsLabel}>Shorts</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: '#fff', paddingHorizontal: spacing.xl, textAlign: 'center' },
  thumb: { width: '100%', height: '100%' },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.lg },
  title: { color: '#fff', fontSize: 16, fontWeight: '700', lineHeight: 22 },
  channel: { color: '#fff', fontSize: 14, marginTop: spacing.xs, opacity: 0.9 },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: spacing.lg },
  shortsLabel: { color: '#fff', fontSize: 20, fontWeight: '800' },
});
