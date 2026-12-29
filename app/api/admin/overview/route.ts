import { handleAdminOverview } from '@/lib/server/handlers/admin';

export async function GET(request: Request) {
  return handleAdminOverview(request);
}
