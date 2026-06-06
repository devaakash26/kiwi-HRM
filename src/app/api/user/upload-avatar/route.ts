import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";

// Max ~800KB base64 (roughly 600KB image after encoding overhead)
const MAX_SIZE = 900_000;

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file)
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  if (!file.type.startsWith("image/"))
    return NextResponse.json({ error: "Must be an image" }, { status: 400 });

  const bytes = await file.arrayBuffer();
  if (bytes.byteLength > MAX_SIZE) {
    return NextResponse.json(
      { error: "Image too large (max 600KB)" },
      { status: 413 },
    );
  }

  const base64 = Buffer.from(bytes).toString("base64");
  const dataUrl = `data:${file.type};base64,${base64}`;

  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);
  await userRepo.update({ id: session.user.id }, { image: dataUrl });

  return NextResponse.json({ image: dataUrl });
}
