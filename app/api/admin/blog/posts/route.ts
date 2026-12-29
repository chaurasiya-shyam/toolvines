import { handleAdminBlogList, handleAdminBlogSave } from '@/lib/server/handlers/blog';

export async function GET(request: Request) {
  return handleAdminBlogList(request);
}

export async function POST(request: Request) {
  return handleAdminBlogSave(request);
}
