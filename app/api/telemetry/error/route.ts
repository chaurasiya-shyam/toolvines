import { handleTelemetryError } from '@/lib/server/handlers/webhooks';

export async function POST(request: Request) {
  return handleTelemetryError(request);
}
