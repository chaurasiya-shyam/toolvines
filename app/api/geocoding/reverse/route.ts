import { handleGeocodingReverse } from '@/lib/server/handlers/proxy-feeds';

export async function GET(request: Request) {
  return handleGeocodingReverse(request);
}
