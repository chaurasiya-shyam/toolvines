'use client';

import type { ReactNode } from 'react';
import { trackToolEvent } from '@/lib/analytics/tool-events';

type Details = Parameters<typeof trackToolEvent>[1];

/** Counts clicks on a recommended tool. The card inside it stays server-rendered. */
export function RecommendationTracker({ details, children }: { details: Details; children: ReactNode }) {
  return <div onClick={() => trackToolEvent('tool_recommendation_clicked', details)}>{children}</div>;
}
