import { handleOgSvg } from '@/lib/server/handlers/og';

export const runtime = 'nodejs';

/** Same share picture as production, where the API service answers this address. */
export function GET(request: Request) {
  return handleOgSvg(request);
}
