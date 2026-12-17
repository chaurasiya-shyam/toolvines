import { handleCountries } from '@/lib/server/handlers/proxy-feeds';

export async function GET(request: Request) {
  return handleCountries(request);
}
