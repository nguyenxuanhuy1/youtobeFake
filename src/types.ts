export type Video = {
  id: string;
  title: string;
  channelTitle: string;
  channelId: string;
  thumbnail: string;
  publishedAt: string;
  description?: string;
  // statistics (chỉ có khi gọi endpoint /videos)
  viewCount?: string;
  likeCount?: string;
  commentCount?: string;
  duration?: string; // ISO 8601, ví dụ PT4M13S
};

export type Channel = {
  id: string;
  title: string;
  avatar: string;
  description?: string;
  subscriberCount?: string;
  videoCount?: string;
};

export type Comment = {
  id: string;
  author: string;
  authorAvatar: string;
  text: string;
  likeCount: number;
  publishedAt: string;
};
