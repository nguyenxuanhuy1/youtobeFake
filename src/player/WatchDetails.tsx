import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import CommentItem from '@/components/CommentItem';
import VideoCard from '@/components/VideoCard';
import {
  getChannel,
  getComments,
  getRelated,
  getVideoDetails,
} from '@/api/youtube';
import { addToList, isInList, toggleInList } from '@/storage/library';
import { Channel, Comment, Video } from '@/types';
import { colors, spacing } from '@/theme';
import { formatViews, timeAgo } from '@/utils/format';

const INITIAL_COMMENTS = 3;

/** Nội dung trang xem (không gồm trình phát — trình phát do PlayerHost render). */
export default function WatchDetails({
  id,
  onExpandChannel,
}: {
  id: string;
  onExpandChannel?: () => void;
}) {
  const router = useRouter();
  const [video, setVideo] = useState<Video | null>(null);
  const [channel, setChannel] = useState<Channel | null>(null);
  const [related, setRelated] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [descOpen, setDescOpen] = useState(false);

  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [watchLater, setWatchLater] = useState(false);

  const [comments, setComments] = useState<Comment[]>([]);
  const [commentToken, setCommentToken] = useState<string | undefined>(undefined);
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  const [loadingMoreComments, setLoadingMoreComments] = useState(false);
  const [showComments, setShowComments] = useState(false); // chỉ tải bình luận khi người dùng bấm
  const [loadingComments, setLoadingComments] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setComments([]);
    setCommentsExpanded(false);
    setShowComments(false); // đổi video -> thu gọn lại, chưa tải bình luận
    (async () => {
      try {
        const v = await getVideoDetails(id);
        if (!alive) return;
        setVideo(v);
        if (v) {
          addToList('history', v);
          isInList('liked', v.id).then((x) => alive && setLiked(x));
          isInList('saved', v.id).then((x) => alive && setSaved(x));
          isInList('watchLater', v.id).then((x) => alive && setWatchLater(x));
          getChannel(v.channelId).then((c) => alive && setChannel(c));
          getRelated(v.channelTitle).then(
            (r) => alive && setRelated(r.filter((x) => x.id !== id))
          );
          // KHÔNG tự tải bình luận nữa — chờ người dùng bấm "Xem bình luận".
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  const onShare = () => {
    Share.share({ message: `https://youtu.be/${id}` });
  };

  const toggle = async (
    key: 'liked' | 'saved' | 'watchLater',
    setter: (v: boolean) => void
  ) => {
    if (!video) return;
    const next = await toggleInList(key, video);
    setter(next);
  };

  const loadMoreComments = async () => {
    if (loadingMoreComments || !commentToken) return;
    setLoadingMoreComments(true);
    try {
      const { comments: more, nextPageToken } = await getComments(id, commentToken);
      setComments((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        return [...prev, ...more.filter((c) => !seen.has(c.id))];
      });
      setCommentToken(nextPageToken);
    } finally {
      setLoadingMoreComments(false);
    }
  };

  // Bấm "Xem bình luận" -> giờ mới tải bình luận.
  const openComments = async () => {
    setShowComments(true);
    if (comments.length > 0) return; // đã tải rồi
    setLoadingComments(true);
    try {
      const res = await getComments(id);
      setComments(res.comments);
      setCommentToken(res.nextPageToken);
    } finally {
      setLoadingComments(false);
    }
  };

  const openChannel = () => {
    if (!video) return;
    onExpandChannel?.();
    router.push({ pathname: '/channel/[id]', params: { id: video.channelId } });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.text} />
      </View>
    );
  }

  const shownComments = commentsExpanded ? comments : comments.slice(0, INITIAL_COMMENTS);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }}>
      <Pressable style={styles.info} onPress={() => setDescOpen((o) => !o)}>
        <Text style={styles.title}>{video?.title}</Text>
        <Text style={styles.stats}>
          {formatViews(video?.viewCount)} · {timeAgo(video?.publishedAt)}
          {'  '}
          <Text style={styles.more}>{descOpen ? '… Thu gọn' : '…thêm'}</Text>
        </Text>
        {descOpen && !!video?.description && (
          <Text style={styles.desc}>{video.description}</Text>
        )}
      </Pressable>

      <Pressable style={styles.channelRow} onPress={openChannel}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {video?.channelTitle?.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.channelName}>{video?.channelTitle}</Text>
          {!!channel?.subscriberCount && (
            <Text style={styles.subs}>
              {formatViews(channel.subscriberCount).replace('lượt xem', 'người đăng ký')}
            </Text>
          )}
        </View>
        <View style={styles.subscribeBtn}>
          <Text style={styles.subscribeText}>Đăng ký</Text>
        </View>
      </Pressable>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.actions}
      >
        <ActionChip
          icon={liked ? 'thumbs-up' : 'thumbs-up-outline'}
          label={video?.likeCount ? formatViews(video.likeCount).split(' ')[0] : 'Thích'}
          active={liked}
          onPress={() => toggle('liked', setLiked)}
        />
        <ActionChip icon="thumbs-down-outline" label="Không thích" />
        <ActionChip icon="share-social-outline" label="Chia sẻ" onPress={onShare} />
        <ActionChip
          icon={watchLater ? 'time' : 'time-outline'}
          label="Xem sau"
          active={watchLater}
          onPress={() => toggle('watchLater', setWatchLater)}
        />
        <ActionChip
          icon={saved ? 'bookmark' : 'bookmark-outline'}
          label="Lưu"
          active={saved}
          onPress={() => toggle('saved', setSaved)}
        />
      </ScrollView>

      <View style={styles.commentsSection}>
        <Text style={styles.sectionTitle}>
          Bình luận
          {video?.commentCount ? ` · ${formatViews(video.commentCount).split(' ')[0]}` : ''}
        </Text>

        {!showComments ? (
          // Chưa mở: chỉ hiện nút, bấm mới tải (đỡ rối giao diện)
          <Pressable style={styles.moreBtn} onPress={openComments}>
            <Text style={styles.moreBtnText}>Xem bình luận</Text>
          </Pressable>
        ) : loadingComments ? (
          <ActivityIndicator color={colors.text} style={{ paddingVertical: spacing.md }} />
        ) : comments.length === 0 ? (
          <Text style={styles.muted}>Chưa có bình luận hoặc đã bị tắt.</Text>
        ) : (
          <>
            {shownComments.map((c) => (
              <CommentItem key={c.id} comment={c} />
            ))}
            {!commentsExpanded && comments.length > INITIAL_COMMENTS && (
              <Pressable style={styles.moreBtn} onPress={() => setCommentsExpanded(true)}>
                <Text style={styles.moreBtnText}>Xem thêm bình luận</Text>
              </Pressable>
            )}
            {commentsExpanded && commentToken && (
              <Pressable
                style={styles.moreBtn}
                onPress={loadMoreComments}
                disabled={loadingMoreComments}
              >
                {loadingMoreComments ? (
                  <ActivityIndicator color={colors.text} size="small" />
                ) : (
                  <Text style={styles.moreBtnText}>Tải thêm bình luận</Text>
                )}
              </Pressable>
            )}
          </>
        )}
      </View>

      <View style={styles.related}>
        <Text style={styles.sectionTitle}>Tiếp theo</Text>
        {related.map((v) => (
          <VideoCard key={v.id} video={v} />
        ))}
      </View>
    </ScrollView>
  );
}

function ActionChip({
  icon,
  label,
  active,
  onPress,
}: {
  icon: any;
  label: string;
  active?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable style={[styles.actionChip, active && styles.actionChipActive]} onPress={onPress}>
      <Ionicons name={icon} size={18} color={active ? colors.background : colors.text} />
      <Text style={[styles.actionText, active && { color: colors.background }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { padding: spacing.xl, alignItems: 'center' },
  info: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  title: { color: colors.text, fontSize: 17, fontWeight: '700', lineHeight: 23 },
  stats: { color: colors.textSecondary, fontSize: 13, marginTop: spacing.xs },
  more: { color: colors.text, fontWeight: '600' },
  desc: { color: colors.text, fontSize: 14, lineHeight: 20, marginTop: spacing.md },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 18 },
  channelName: { color: colors.text, fontSize: 15, fontWeight: '700' },
  subs: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  subscribeBtn: {
    backgroundColor: colors.text,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
  },
  subscribeText: { color: colors.background, fontWeight: '700' },
  actions: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.md },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
  },
  actionChipActive: { backgroundColor: colors.text },
  actionText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  commentsSection: {
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  muted: { color: colors.textSecondary, paddingHorizontal: spacing.lg, fontSize: 14 },
  moreBtn: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: 20,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
  },
  moreBtnText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  related: {
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
