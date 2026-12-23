import { handleAdminLogout } from '@/lib/server/handlers/admin';

export async function POST() {
  return handleAdminLogout();
}
