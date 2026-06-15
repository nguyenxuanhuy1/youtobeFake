import { Image } from 'react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { usePlayer } from '@/player/PlayerContext';
import { Video } from '@/types';
import { colors, spacing } from '@/theme';
import { formatDuration, formatViews, timeAgo } from '@/utils/format';

export default function VideoCard({ video }: { video: Video }) {
  const router = useRouter();
  const { open, minimize } = usePlayer();

  return (
    <Pressable
      style={styles.container}
      onPress={() => open(video)}
      android_ripple={{ color: colors.surfaceAlt }}
    >
      <View style={styles.thumbWrap}>
        <Image source={{ uri: video.thumbnail }} style={styles.thumbnail} />
        {!!video.duration && (
          <View style={styles.durationBadge}>
            <Text style={styles.durationText}>
              {formatDuration(video.duration)}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.meta}>
        <Pressable
          onPress={() => {
            if (!video.channelId) return;
            minimize(); // thu nhỏ player để thấy trang kênh
            router.push({ pathname: '/channel/[id]', params: { id: video.channelId } });
          }}
          style={styles.avatar}
        >
          <Text style={styles.avatarText}>
            {video.channelTitle.charAt(0).toUpperCase()}
          </Text>
        </Pressable>
        <View style={styles.textBlock}>
          <Text style={styles.title} numberOfLines={2}>
            {video.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {video.channelTitle}
            {video.viewCount ? ` · ${formatViews(video.viewCount)}` : ''}
            {` · ${timeAgo(video.publishedAt)}`}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.lg },
  thumbWrap: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.surface },
  thumbnail: { width: '100%', height: '100%' },
  durationBadge: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  durationText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  meta: { flexDirection: 'row', paddingHorizontal: spacing.md, paddingTop: spacing.md },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  textBlock: { flex: 1 },
  title: { color: colors.text, fontSize: 15, fontWeight: '600', lineHeight: 20 },
  subtitle: { color: colors.textSecondary, fontSize: 13, marginTop: 4 },
});
