import { handleAdminSession } from '@/lib/server/handlers/admin';

export async function GET(request: Request) {
  return handleAdminSession(request);
}
