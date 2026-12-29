import { handleAdminLogin } from '@/lib/server/handlers/admin';

export async function POST(request: Request) {
  return handleAdminLogin(request);
}
