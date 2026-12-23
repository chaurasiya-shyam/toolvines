import { handleAnalyticsCollect } from '@/lib/server/handlers/analytics';

export async function POST(request: Request) {
  return handleAnalyticsCollect(request);
}
