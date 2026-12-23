export type VoteReaction = 'like' | 'dislike' | null;

export interface ToolComment {
  id: string;
  toolId: string;
  author: string;
  body: string;
  createdAt: string;
  /** New comments wait as 'pending' until an admin publishes them. */
  status: 'published' | 'pending' | 'hidden';
}

export interface ToolEngagementSummary {
  toolId: string;
  likes: number;
  dislikes: number;
  starSum: number;
  starCount: number;
  avgRating: number;
  totalComments: number;
  comments: Omit<ToolComment, 'status'>[];
  viewerVote: {
    reaction: VoteReaction;
    stars: number | null;
  };
}

export interface DailyAnalyticsPoint {
  date: string;
  pageviews: number;
  completions: number;
  externalVisits: number;
  desktop: number;
  mobile: number;
  tablet: number;
}

export interface SourceBreakdownItem {
  key: string;
  label: string;
  visits: number;
}

export interface ToolPerformanceRow {
  toolId: string;
  toolName: string;
  categoryId: string;
  views: number;
  completions: number;
  completionRate: number;
  likes: number;
  dislikes: number;
  starCount: number;
  avgRating: number;
  commentCount: number;
}

export interface FeedbackSummaryItem {
  feedbackId: string;
  type: string;
  toolId: string;
  message: string;
  email: string | null;
  url: string | null;
  createdAt: string;
}

export interface AdminAnalyticsOverview {
  ok: true;
  days: number;
  generatedAt: string;
  totals: {
    pageviews: number;
    completions: number;
    completionRate: number;
    externalVisits: number;
    totalLikes: number;
    totalDislikes: number;
    totalStarVotes: number;
    avgSiteRating: number;
    totalComments: number;
  };
  daily: DailyAnalyticsPoint[];
  channels: SourceBreakdownItem[];
  referrers: { domain: string; visits: number }[];
  utmSources: { source: string; visits: number }[];
  countries: { code: string; visits: number }[];
  hosts: { host: string; visits: number }[];
  devices: {
    desktop: number;
    mobile: number;
    tablet: number;
  };
  topTools: ToolPerformanceRow[];
  topRatedTools: ToolPerformanceRow[];
  needsAttentionTools: ToolPerformanceRow[];
  recentComments: (ToolComment & { toolName: string })[];
  recentFeedback: FeedbackSummaryItem[];
  aiUsage: {
    exceeded: boolean;
    spentUsd: number;
    capUsd: number;
    requestsToday: number;
    reqCap: number;
    nextResetAt: string;
  };
}
