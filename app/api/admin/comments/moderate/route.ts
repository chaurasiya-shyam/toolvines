import { handleAdminModerateComment } from '@/lib/server/handlers/admin';

export async function POST(request: Request) {
  return handleAdminModerateComment(request);
}
