import { handleEngagementGet } from '@/lib/server/handlers/engagement';

export async function GET(request: Request) {
  return handleEngagementGet(request);
}
