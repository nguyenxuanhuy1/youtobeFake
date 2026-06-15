import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { resolveStream } from '@/api/stream';
import { colors } from '@/theme';

/**
 * Trình phát Shorts — CHỈ dùng player gốc (expo-video), KHÔNG iframe, KHÔNG quảng cáo.
 * - Lấy luồng trực tiếp qua Piped, lặp lại liên tục (loop) như Shorts thật.
 * - contentFit="cover" để video dọc lấp đầy màn (cắt nhẹ 2 bên).
 */
export default function ShortsPlayer({
  videoId,
  width,
  height,
}: {
  videoId: string;
  width: number;
  height: number;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  const player = useVideoPlayer(null, (p) => {
    p.loop = true;
    p.muted = false;
  });

  useEffect(() => {
    let alive = true;
    setUrl(null);
    setStatus('loading');
    resolveStream(videoId)
      .then((s) => {
        if (!alive) return;
        if (s) {
          setUrl(s.url);
          setStatus('ready');
        } else {
          setStatus('error');
        }
      })
      .catch(() => alive && setStatus('error'));
    return () => {
      alive = false;
    };
  }, [videoId]);

  useEffect(() => {
    if (url) {
      player.replace(url);
      player.play();
    }
  }, [url, player]);

  return (
    <View style={[styles.clip, { width, height }]}>
      {status === 'ready' ? (
        <VideoView
          player={player}
          style={{ width, height }}
          contentFit="cover"
          nativeControls={false}
        />
      ) : (
        <View style={styles.center}>
          {status === 'loading' ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.err}>Không tải được Short này</Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
  },
  center: { alignItems: 'center', justifyContent: 'center' },
  err: { color: colors.textSecondary, fontSize: 13 },
});
