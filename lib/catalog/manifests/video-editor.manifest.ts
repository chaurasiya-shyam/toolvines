import type { ToolManifest } from '@/lib/catalog/types';

export const videoEditorManifest: ToolManifest = {
  toolId: 'video-editor',
  assistant: {
    title: 'Describe Video Project',
    badgeText: 'Smart Studio Setup',
    description: 'Describe resolution, tracks, captions, or resizing preferences to quickly prefill your timeline settings.',
    placeholder: 'Example: 9:16 vertical shorts video with active subtitles and contrast reframing',
    hints: [
      '16:9 YouTube video with audio sync',
      '9:16 TikTok Reels with auto silence removal',
      '1:1 square video post with logo watermark',
    ],
    ctaLabel: 'Setup Project',
  },
  presets: [
    {
      id: 'youtube-shorts',
      label: 'YouTube Shorts / Reels (9:16)',
      description: 'Ideal vertical setup with subtitle animations.',
      suggestion: { notes: 'aspect:9:16 tracks:audio,video,text subtitles:tiktok' },
    },
    {
      id: 'youtube-video',
      label: 'Standard YouTube Video (16:9)',
      description: 'Classic horizontal widescreen format.',
      suggestion: { notes: 'aspect:16:9 tracks:video,audio format:mp4' },
    },
    {
      id: 'square-reframe',
      label: 'Social Square (1:1)',
      description: 'Best for Instagram and LinkedIn feeds with smart zoom.',
      suggestion: { notes: 'aspect:1:1 reframe:true' },
    },
  ],
  schema: {
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 10,
  },
};
