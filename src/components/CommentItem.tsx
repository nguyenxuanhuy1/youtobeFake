import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Comment } from '@/types';
import { colors, spacing } from '@/theme';
import { timeAgo } from '@/utils/format';

export default function CommentItem({ comment }: { comment: Comment }) {
  return (
    <View style={styles.container}>
      <Image source={{ uri: comment.authorAvatar }} style={styles.avatar} />
      <View style={{ flex: 1 }}>
        <Text style={styles.meta}>
          {comment.author} · {timeAgo(comment.publishedAt)}
        </Text>
        <Text style={styles.text}>{comment.text}</Text>
        <View style={styles.likeRow}>
          <Ionicons name="thumbs-up-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.likeCount}>{comment.likeCount > 0 ? comment.likeCount : ''}</Text>
          <Ionicons
            name="thumbs-down-outline"
            size={14}
            color={colors.textSecondary}
            style={{ marginLeft: spacing.md }}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surface },
  meta: { color: colors.textSecondary, fontSize: 12 },
  text: { color: colors.text, fontSize: 14, marginTop: 2, lineHeight: 19 },
  likeRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs, gap: 4 },
  likeCount: { color: colors.textSecondary, fontSize: 12 },
});
