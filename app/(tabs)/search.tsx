import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import VideoCard from '@/components/VideoCard';
import { getSuggestions, searchVideos } from '@/api/youtube';
import {
  addSearchHistory,
  getSearchHistory,
  removeSearchHistory,
} from '@/storage/searchHistory';
import { Video } from '@/types';
import { colors, spacing } from '@/theme';

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Video[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextToken = useRef<string | undefined>(undefined);
  const lastQuery = useRef('');

  // Gợi ý + lịch sử
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [showSuggest, setShowSuggest] = useState(true);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    getSearchHistory().then(setRecent);
  }, []);

  // Lấy gợi ý khi gõ (debounce 250ms)
  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }
    debounce.current = setTimeout(async () => {
      const s = await getSuggestions(query);
      setSuggestions(s);
    }, 250);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [query]);

  const runSearch = useCallback(async (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    Keyboard.dismiss();
    setQuery(q);
    setShowSuggest(false);
    lastQuery.current = q;
    setLoading(true);
    setSearched(true);
    setError(null);
    addSearchHistory(q).then(() => getSearchHistory().then(setRecent));
    try {
      const { videos, nextPageToken } = await searchVideos(q);
      setResults(videos);
      nextToken.current = nextPageToken;
    } catch (e: any) {
      setError(e.message ?? 'Lỗi tìm kiếm.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (loadingMore || loading || !nextToken.current) return;
    setLoadingMore(true);
    try {
      const { videos: more, nextPageToken } = await searchVideos(
        lastQuery.current,
        nextToken.current
      );
      setResults((prev) => {
        const seen = new Set(prev.map((v) => v.id));
        return [...prev, ...more.filter((v) => !seen.has(v.id))];
      });
      nextToken.current = nextPageToken;
    } catch {
      nextToken.current = undefined;
    } finally {
      setLoadingMore(false);
    }
  }, [loading, loadingMore]);

  const onRemoveRecent = async (q: string) => {
    await removeSearchHistory(q);
    setRecent((prev) => prev.filter((x) => x !== q));
  };

  // Dữ liệu cho panel gợi ý: đang gõ -> suggestions; trống -> lịch sử gần đây
  const isTyping = query.trim().length > 0;
  const panelData = isTyping ? suggestions : recent;
  const showPanel = showSuggest && panelData.length > 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={colors.textSecondary} />
        <TextInput
          style={styles.input}
          placeholder="Tìm kiếm trên MyTube"
          placeholderTextColor={colors.textSecondary}
          value={query}
          onChangeText={(t) => {
            setQuery(t);
            setShowSuggest(true);
          }}
          onFocus={() => setShowSuggest(true)}
          onSubmitEditing={() => runSearch(query)}
          returnKeyType="search"
          autoFocus
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      {showPanel ? (
        <FlatList
          data={panelData}
          keyExtractor={(item, i) => item + i}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            !isTyping ? <Text style={styles.recentHeader}>Tìm kiếm gần đây</Text> : null
          }
          renderItem={({ item }) => (
            <Pressable style={styles.suggestRow} onPress={() => runSearch(item)}>
              <Ionicons
                name={isTyping ? 'search' : 'time-outline'}
                size={18}
                color={colors.textSecondary}
              />
              <Text style={styles.suggestText} numberOfLines={1}>
                {item}
              </Text>
              {!isTyping ? (
                <Pressable onPress={() => onRemoveRecent(item)} hitSlop={8}>
                  <Ionicons name="close" size={18} color={colors.textSecondary} />
                </Pressable>
              ) : (
                <Ionicons name="arrow-up-outline" size={16} color={colors.textSecondary} style={styles.flip} />
              )}
            </Pressable>
          )}
        />
      ) : loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.text} size="large" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.muted}>{error}</Text>
        </View>
      ) : !searched ? (
        <View style={styles.center}>
          <Ionicons name="search" size={48} color={colors.border} />
          <Text style={styles.muted}>Nhập từ khoá để tìm video</Text>
        </View>
      ) : results.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.muted}>Không tìm thấy kết quả.</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <VideoCard video={item} />}
          contentContainerStyle={{ paddingVertical: spacing.md }}
          keyboardShouldPersistTaps="handled"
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: 24,
    height: 44,
  },
  input: { flex: 1, color: colors.text, fontSize: 15 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  muted: { color: colors.textSecondary, fontSize: 15 },
  recentHeader: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  suggestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  suggestText: { flex: 1, color: colors.text, fontSize: 15 },
  flip: { transform: [{ rotate: '45deg' }] },
});
