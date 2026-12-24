import { asOwner, reply } from "@/lib/reviewSession";

export const maxDuration = 100;

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[\w-]{1,64}$/.test(id)) return reply(404, "No such post");
  return asOwner(`posts/${id}/decision`, {
    method: "PUT",
    body: await request.text(),
  });
}
