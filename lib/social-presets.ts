export interface SocialPreset {
  id: string;
  label: string;
  width: number;
  height: number;
  /** The network shows this picture as a circle. */
  round?: boolean;
  /** Middle area, in pixels, that every screen shows. */
  safe?: { width: number; height: number };
  /** Largest file the network accepts. */
  maxBytes?: number;
}

export interface SocialPlatform {
  id: string;
  label: string;
  presets: SocialPreset[];
}

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    presets: [
      { id: 'ig-portrait', label: 'Portrait post', width: 1080, height: 1350 },
      { id: 'ig-square', label: 'Square post', width: 1080, height: 1080 },
      { id: 'ig-landscape', label: 'Wide post', width: 1080, height: 566 },
      { id: 'ig-story', label: 'Story or Reel', width: 1080, height: 1920 },
      { id: 'ig-profile', label: 'Profile picture', width: 400, height: 400, round: true },
    ],
  },
  {
    id: 'facebook',
    label: 'Facebook',
    presets: [
      { id: 'fb-shared', label: 'Post', width: 1200, height: 630 },
      { id: 'fb-cover', label: 'Cover photo', width: 851, height: 315 },
      { id: 'fb-story', label: 'Story', width: 1080, height: 1920 },
      { id: 'fb-profile', label: 'Profile picture', width: 400, height: 400, round: true },
      { id: 'fb-event', label: 'Event cover', width: 1920, height: 1005 },
    ],
  },
  {
    id: 'youtube',
    label: 'YouTube',
    presets: [
      { id: 'yt-thumbnail', label: 'Thumbnail', width: 1280, height: 720, maxBytes: 2_000_000 },
      { id: 'yt-banner', label: 'Channel banner', width: 2560, height: 1440, safe: { width: 1235, height: 338 }, maxBytes: 6_000_000 },
      { id: 'yt-profile', label: 'Profile picture', width: 800, height: 800, round: true },
    ],
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    presets: [
      { id: 'li-profile', label: 'Profile picture', width: 400, height: 400, round: true },
      { id: 'li-banner', label: 'Background', width: 1584, height: 396 },
      { id: 'li-post', label: 'Post', width: 1200, height: 627 },
      { id: 'li-logo', label: 'Company logo', width: 300, height: 300 },
    ],
  },
  {
    id: 'twitter',
    label: 'X (Twitter)',
    presets: [
      { id: 'x-profile', label: 'Profile picture', width: 400, height: 400, round: true },
      { id: 'x-header', label: 'Header', width: 1500, height: 500 },
      { id: 'x-post', label: 'Post', width: 1600, height: 900 },
    ],
  },
  {
    id: 'pinterest',
    label: 'Pinterest',
    presets: [
      { id: 'pin-standard', label: 'Pin', width: 1000, height: 1500 },
      { id: 'pin-profile', label: 'Profile picture', width: 400, height: 400, round: true },
      { id: 'pin-board', label: 'Board cover', width: 600, height: 600 },
    ],
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    presets: [
      { id: 'tt-video', label: 'Video cover', width: 1080, height: 1920 },
      { id: 'tt-profile', label: 'Profile picture', width: 400, height: 400, round: true },
    ],
  },
  {
    id: 'threads',
    label: 'Threads',
    presets: [
      { id: 'th-post', label: 'Post', width: 1080, height: 1350 },
      { id: 'th-profile', label: 'Profile picture', width: 400, height: 400, round: true },
    ],
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    presets: [
      { id: 'wa-profile', label: 'Profile picture', width: 640, height: 640, round: true },
      { id: 'wa-status', label: 'Status', width: 1080, height: 1920 },
      { id: 'wa-backdrop', label: 'Chat wallpaper', width: 1080, height: 1920 },
    ],
  },
  {
    id: 'logo',
    label: 'Logo or icon',
    presets: [
      { id: 'logo-square', label: 'Square logo', width: 500, height: 500 },
      { id: 'logo-round', label: 'Round icon', width: 256, height: 256, round: true },
      { id: 'logo-favicon', label: 'Favicon', width: 32, height: 32 },
    ],
  },
];
