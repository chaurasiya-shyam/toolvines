import { handleSpaceLaunches } from '@/lib/server/handlers/proxy-feeds';

export async function GET() {
  return handleSpaceLaunches();
}
