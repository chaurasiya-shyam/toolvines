import type { ToolManifest } from '@/lib/catalog/types';

export const exifViewerManifest: ToolManifest = {
  toolId: 'exif-viewer',
  assistant: {
    title: 'Describe EXIF Data to Extract',
    badgeText: 'Smart EXIF Inspector',
    description:
      'Describe what photo data you are looking for — camera settings, GPS location, or capture date — to quickly surface the relevant EXIF fields.',
    placeholder: 'Example: extract GPS location and camera model from a JPG photo',
    hints: [
      'extract GPS coordinates from travel photo',
      'check camera model ISO aperture and shutter speed',
      'find date and time photo was taken',
    ],
    ctaLabel: 'Extract EXIF Data',
  },
  presets: [
    {
      id: 'camera-settings',
      label: 'Camera Settings',
      description: 'Show camera model, ISO, aperture, shutter speed, and focal length.',
      suggestion: { notes: 'focus:camera model iso aperture shutter speed focal length' },
    },
    {
      id: 'gps-location',
      label: 'GPS Location',
      description: 'Extract GPS latitude, longitude, and altitude from the photo.',
      suggestion: { notes: 'focus:gps latitude longitude altitude photo location' },
    },
    {
      id: 'capture-date',
      label: 'Date & Time Captured',
      description: 'Find the exact date, time, and timezone when the photo was taken.',
      suggestion: { notes: 'focus:datetime photo capture date time timezone' },
    },
  ],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
