export interface YouTubeUser {
  id: string;
  displayName: string;
  avatarUrl?: string;
  email?: string;
}

export interface YouTubePlaylist {
  id: string;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  videoCount?: number;
  channelTitle?: string;
}

export interface YouTubeVideo {
  id: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  duration?: string;
  publishedAt?: string;
}

export interface YouTubeTokenResponse {
  access_token: string;
  expires_in: number;
  scope: string;
  token_type: string;
}
