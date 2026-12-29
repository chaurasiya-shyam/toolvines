import { handleAdminBooksDelete } from '@/lib/server/handlers/blog';

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return handleAdminBooksDelete(request, id);
}
