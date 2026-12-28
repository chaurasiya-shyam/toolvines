import { handleAdminLogout } from '@/lib/server/handlers/admin';

export async function POST(request: Request) {
  return handleAdminLogout(request);
}
