export interface SocialPreset {
  id: string;
  label: string;
  width: number;
  height: number;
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
      { id: 'ig-square', label: 'Square Post', width: 1080, height: 1080 },
      { id: 'ig-portrait', label: 'Portrait Post', width: 1080, height: 1350 },
      { id: 'ig-landscape', label: 'Landscape Post', width: 1080, height: 566 },
      { id: 'ig-story', label: 'Story / Reel', width: 1080, height: 1920 },
      { id: 'ig-profile', label: 'Profile Picture', width: 320, height: 320 },
    ],
  },
  {
    id: 'facebook',
    label: 'Facebook',
    presets: [
      { id: 'fb-shared', label: 'Shared Post', width: 1200, height: 630 },
      { id: 'fb-cover', label: 'Cover Photo', width: 820, height: 312 },
      { id: 'fb-story', label: 'Story', width: 1080, height: 1920 },
      { id: 'fb-profile', label: 'Profile Picture', width: 170, height: 170 },
      { id: 'fb-event', label: 'Event Cover', width: 1200, height: 628 },
    ],
  },
  {
    id: 'youtube',
    label: 'YouTube',
    presets: [
      { id: 'yt-thumbnail', label: 'Video Thumbnail', width: 1280, height: 720 },
      { id: 'yt-banner', label: 'Channel Banner (TV / Desktop)', width: 2560, height: 1440 },
      { id: 'yt-banner-mobile', label: 'Channel Banner (Mobile Safe Area)', width: 1235, height: 338 },
      { id: 'yt-profile', label: 'Profile Picture', width: 800, height: 800 },
    ],
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    presets: [
      { id: 'li-profile', label: 'Profile Picture', width: 400, height: 400 },
      { id: 'li-banner', label: 'Background / Cover', width: 1584, height: 396 },
      { id: 'li-post', label: 'Post Image', width: 1200, height: 627 },
      { id: 'li-logo', label: 'Company Logo', width: 300, height: 300 },
    ],
  },
  {
    id: 'twitter',
    label: 'X (Twitter)',
    presets: [
      { id: 'x-profile', label: 'Profile Picture', width: 400, height: 400 },
      { id: 'x-header', label: 'Header Photo', width: 1500, height: 500 },
      { id: 'x-post', label: 'Post Image', width: 1600, height: 900 },
    ],
  },
  {
    id: 'pinterest',
    label: 'Pinterest',
    presets: [
      { id: 'pin-standard', label: 'Standard Pin', width: 1000, height: 1500 },
      { id: 'pin-profile', label: 'Profile Photo', width: 165, height: 165 },
      { id: 'pin-board', label: 'Board Cover Image', width: 600, height: 600 },
    ],
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    presets: [
      { id: 'tt-video', label: 'Video Cover', width: 1080, height: 1920 },
      { id: 'tt-profile', label: 'Profile Photo', width: 200, height: 200 },
    ],
  },
  {
    id: 'threads',
    label: 'Threads',
    presets: [
      { id: 'th-post', label: 'Thread Post Image', width: 1080, height: 1350 },
      { id: 'th-profile', label: 'Profile Photo', width: 320, height: 320 },
    ],
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    presets: [
      { id: 'wa-profile', label: 'Profile Image', width: 640, height: 640 },
      { id: 'wa-status', label: 'Status/Story', width: 1080, height: 1920 },
      { id: 'wa-backdrop', label: 'Chat Wallpaper', width: 1080, height: 1920 },
    ],
  },
  {
    id: 'logo',
    label: 'Logo / Icon',
    presets: [
      { id: 'logo-square', label: 'Square Logo', width: 500, height: 500 },
      { id: 'logo-round', label: 'Round Icon', width: 256, height: 256 },
      { id: 'logo-favicon', label: 'Favicon', width: 32, height: 32 },
    ],
  },
];
