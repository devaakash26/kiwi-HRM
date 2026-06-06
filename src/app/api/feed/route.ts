import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { Post } from "@/lib/db/entities/Post";
import { User } from "@/lib/db/entities/User";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const companyId = session.user.companyId;
  const ds = await getDataSource();
  const postRepo = ds.getRepository(Post);

  const posts = await postRepo.find({
    where: companyId ? { companyId } : {},
    relations: { author: true },
    order: { createdAt: "DESC" },
    take: 20,
  });

  const safe = posts.map((p) => ({
    id: p.id,
    content: p.content,
    type: p.type,
    createdAt: p.createdAt.toISOString(),
    author: {
      id: p.author.id,
      name: p.author.name,
      image: p.author.image,
      designation: p.author.designation,
    },
  }));

  return NextResponse.json(safe);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { content, type } = await req.json();
  if (!content?.trim())
    return NextResponse.json({ error: "Content required" }, { status: 400 });

  const ds = await getDataSource();
  const postRepo = ds.getRepository(Post);

  const post = postRepo.create({
    content: content.trim(),
    type: type ?? "POST",
    authorId: session.user.id,
    companyId: session.user.companyId ?? null,
  });
  await postRepo.save(post);

  // Return with author data
  const userRepo = ds.getRepository(User);
  const author = await userRepo.findOne({ where: { id: session.user.id } });

  return NextResponse.json(
    {
      id: post.id,
      content: post.content,
      type: post.type,
      createdAt: post.createdAt.toISOString(),
      author: {
        id: session.user.id,
        name: author?.name ?? session.user.name,
        image: author?.image ?? session.user.image,
        designation: author?.designation ?? null,
      },
    },
    { status: 201 },
  );
}
