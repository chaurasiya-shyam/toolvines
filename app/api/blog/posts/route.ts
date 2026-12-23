import { handlePublicBlogList } from '@/lib/server/handlers/blog';

export async function GET(request: Request) {
  return handlePublicBlogList(request);
}
