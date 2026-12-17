import { handleSpaceApod } from '@/lib/server/handlers/proxy-feeds';

export async function GET(request: Request) {
  return handleSpaceApod(request);
}
