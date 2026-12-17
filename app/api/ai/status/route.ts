import { handleAiStatus } from '@/lib/server/handlers/ai';

export async function GET(request: Request) {
  return handleAiStatus(request);
}
