import { handleAiStream } from '@/lib/server/handlers/ai';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  return handleAiStream(request);
}
