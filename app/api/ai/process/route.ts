import { handleAiProcess } from '@/lib/server/handlers/ai';

export async function POST(request: Request) {
  return handleAiProcess(request);
}
