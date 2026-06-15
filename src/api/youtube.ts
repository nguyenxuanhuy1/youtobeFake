import axios from 'axios';
import { Channel, Comment, Video } from '@/types';

const API_KEY = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;
const REGION = process.env.EXPO_PUBLIC_REGION_CODE ?? 'VN';
const BASE_URL = 'https://www.googleapis.com/youtube/v3';

const client = axios.create({
  baseURL: BASE_URL,
  params: { key: API_KEY },
});

function assertKey() {
  if (!API_KEY || API_KEY === 'YOUR_API_KEY_HERE') {
    throw new Error(
      'Chưa cấu hình YouTube API key. Hãy tạo file .env từ .env.example và điền EXPO_PUBLIC_YOUTUBE_API_KEY.'
    );
  }
}

function pickThumb(thumbnails: any): string {
  return (
    thumbnails?.high?.url ??
    thumbnails?.medium?.url ??
    thumbnails?.default?.url ??
    ''
  );
}

type Page = { videos: Video[]; nextPageToken?: string };

/** Video thịnh hành. Truyền categoryId để lọc theo thể loại (vd 10=Nhạc, 20=Game). */
export async function getTrending(
  pageToken?: string,
  categoryId?: string
): Promise<Page> {
  assertKey();
  const { data } = await client.get('/videos', {
    params: {
      part: 'snippet,statistics,contentDetails',
      chart: 'mostPopular',
      regionCode: REGION,
      maxResults: 20,
      videoCategoryId: categoryId,
      pageToken,
    },
  });

  const videos: Video[] = data.items.map((item: any) => ({
    id: item.id,
    title: item.snippet.title,
    channelTitle: item.snippet.channelTitle,
    channelId: item.snippet.channelId,
    thumbnail: pickThumb(item.snippet.thumbnails),
    publishedAt: item.snippet.publishedAt,
    viewCount: item.statistics?.viewCount,
    likeCount: item.statistics?.likeCount,
    duration: item.contentDetails?.duration,
  }));

  return { videos, nextPageToken: data.nextPageToken };
}

/** Tìm kiếm video theo từ khoá. Truyền channelId để lấy video của 1 kênh. */
export async function searchVideos(
  query?: string,
  pageToken?: string,
  channelId?: string
): Promise<Page> {
  assertKey();
  const { data } = await client.get('/search', {
    params: {
      part: 'snippet',
      q: query,
      channelId,
      type: 'video',
      order: channelId ? 'date' : 'relevance',
      maxResults: 20,
      regionCode: REGION,
      pageToken,
    },
  });

  const videos: Video[] = data.items
    .filter((item: any) => item.id?.videoId)
    .map((item: any) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      channelId: item.snippet.channelId,
      thumbnail: pickThumb(item.snippet.thumbnails),
      publishedAt: item.snippet.publishedAt,
    }));

  return { videos, nextPageToken: data.nextPageToken };
}

/**
 * Video Shorts (ngắn). YouTube API không có cờ "shorts" riêng,
 * nên dùng search với videoDuration=short + từ khoá #shorts.
 */
export async function getShorts(pageToken?: string): Promise<Page> {
  assertKey();
  const { data } = await client.get('/search', {
    params: {
      part: 'snippet',
      q: '#shorts',
      type: 'video',
      videoDuration: 'short',
      order: 'viewCount',
      maxResults: 15,
      regionCode: REGION,
      pageToken,
    },
  });

  const videos: Video[] = data.items
    .filter((item: any) => item.id?.videoId)
    .map((item: any) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      channelId: item.snippet.channelId,
      thumbnail: pickThumb(item.snippet.thumbnails),
      publishedAt: item.snippet.publishedAt,
    }));

  return { videos, nextPageToken: data.nextPageToken };
}

/** Chi tiết 1 video (view/like/comment count + mô tả đầy đủ). */
export async function getVideoDetails(id: string): Promise<Video | null> {
  assertKey();
  const { data } = await client.get('/videos', {
    params: { part: 'snippet,statistics,contentDetails', id },
  });
  const item = data.items?.[0];
  if (!item) return null;
  return {
    id: item.id,
    title: item.snippet.title,
    channelTitle: item.snippet.channelTitle,
    channelId: item.snippet.channelId,
    thumbnail: pickThumb(item.snippet.thumbnails),
    publishedAt: item.snippet.publishedAt,
    description: item.snippet.description,
    viewCount: item.statistics?.viewCount,
    likeCount: item.statistics?.likeCount,
    commentCount: item.statistics?.commentCount,
    duration: item.contentDetails?.duration,
  };
}

/** Thông tin kênh + avatar. */
export async function getChannel(id: string): Promise<Channel | null> {
  assertKey();
  const { data } = await client.get('/channels', {
    params: { part: 'snippet,statistics', id },
  });
  const item = data.items?.[0];
  if (!item) return null;
  return {
    id: item.id,
    title: item.snippet.title,
    avatar: pickThumb(item.snippet.thumbnails),
    description: item.snippet.description,
    subscriberCount: item.statistics?.subscriberCount,
    videoCount: item.statistics?.videoCount,
  };
}

/** Video của 1 kênh (mới nhất trước). */
export async function getChannelVideos(
  channelId: string,
  pageToken?: string
): Promise<Page> {
  return searchVideos(undefined, pageToken, channelId);
}

/**
 * Bình luận của 1 video (phân trang). Trả về { comments, nextPageToken }.
 * comments = [] nếu video tắt bình luận hoặc lỗi.
 */
export async function getComments(
  videoId: string,
  pageToken?: string
): Promise<{ comments: Comment[]; nextPageToken?: string }> {
  assertKey();
  try {
    const { data } = await client.get('/commentThreads', {
      params: {
        part: 'snippet',
        videoId,
        order: 'relevance',
        maxResults: 10,
        textFormat: 'plainText',
        pageToken,
      },
    });
    const comments = data.items.map((item: any) => {
      const c = item.snippet.topLevelComment.snippet;
      return {
        id: item.id,
        author: c.authorDisplayName,
        authorAvatar: c.authorProfileImageUrl,
        text: c.textDisplay,
        likeCount: c.likeCount ?? 0,
        publishedAt: c.publishedAt,
      } as Comment;
    });
    return { comments, nextPageToken: data.nextPageToken };
  } catch {
    // 403 = bình luận bị tắt, hoặc lỗi quota -> trả rỗng
    return { comments: [] };
  }
}

/**
 * Gợi ý tìm kiếm (autocomplete) như YouTube.
 * Dùng endpoint suggestqueries công khai của Google — KHÔNG tốn quota API key.
 */
export async function getSuggestions(query: string): Promise<string[]> {
  const q = query.trim();
  if (!q) return [];
  try {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&hl=vi&q=${encodeURIComponent(
      q
    )}`;
    const res = await fetch(url);
    const text = await res.text();
    const data = JSON.parse(text);
    return Array.isArray(data?.[1]) ? (data[1] as string[]) : [];
  } catch {
    return [];
  }
}

/** Video gợi ý (search theo tên kênh; relatedToVideoId đã bị YouTube gỡ). */
export async function getRelated(title: string): Promise<Video[]> {
  try {
    const { videos } = await searchVideos(title);
    return videos;
  } catch {
    return [];
  }
}
