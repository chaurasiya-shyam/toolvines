'use client';

import { useEffect } from 'react';
import { trackRecentTool } from '@/lib/user/favorites';

export function RecentToolTracker({ toolId }: { toolId: string }) {
  useEffect(() => {
    trackRecentTool(toolId);
  }, [toolId]);
  return null;
}
