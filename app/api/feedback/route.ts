import { handleFeedback } from '@/lib/server/handlers/webhooks';

export async function POST(request: Request) {
  return handleFeedback(request);
}
