// 共享类型定义

export type Role = "owner" | "visitor";
export type PostType = "text" | "image" | "video" | "live";
export type MediaType = "image" | "video" | "live_cover" | "live_video";

export interface MediaItem {
  id: string;
  type: MediaType;
  url: string;
  thumbUrl?: string;
  width?: number;
  height?: number;
  duration?: number;
  groupId?: string;
  sortOrder: number;
}

export interface PostDTO {
  id: string;
  content: string;
  type: PostType;
  location?: string;
  lat?: number;
  lng?: number;
  createdAt: string;
  author: { name?: string; avatar?: string };
  media: MediaItem[];
  likeCount: number;
  commentCount: number;
}

export interface CommentDTO {
  id: string;
  content: string;
  createdAt: string;
  user: { name?: string; avatar?: string };
  replies?: CommentDTO[];
}
