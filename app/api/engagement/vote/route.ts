import { handleEngagementVote } from '@/lib/server/handlers/engagement';

export async function POST(request: Request) {
  return handleEngagementVote(request);
}
