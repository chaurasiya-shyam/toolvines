import { handleBlogSubmit } from '@/lib/server/handlers/blog-submissions';

export async function POST(request: Request) {
  return handleBlogSubmit(request);
}
