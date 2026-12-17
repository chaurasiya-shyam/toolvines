import { handleWorldbank } from '@/lib/server/handlers/proxy-feeds';

export async function GET(request: Request) {
  return handleWorldbank(request);
}
