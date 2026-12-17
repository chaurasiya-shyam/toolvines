import { handleSatelliteData } from '@/lib/server/handlers/proxy-feeds';

export async function GET() {
  return handleSatelliteData();
}
