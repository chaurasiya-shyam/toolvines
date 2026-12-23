import { handleAdminBooksSave } from '@/lib/server/handlers/blog';

export async function POST(request: Request) {
  return handleAdminBooksSave(request);
}
