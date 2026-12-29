import { handleEngagementComment } from '@/lib/server/handlers/engagement';

export async function POST(request: Request) {
  return handleEngagementComment(request);
}
