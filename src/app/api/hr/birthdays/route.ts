import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/config";
import { getDataSource } from "@/lib/db/data-source";
import { User } from "@/lib/db/entities/User";

// GET: upcoming birthdays in company (same month + next 30 days)
export async function GET(_req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);

  // Get all users in the company with dateOfBirth set
  const where = session.user.companyId
    ? { companyId: session.user.companyId }
    : { id: session.user.id };

  const users = await userRepo.find({ where });

  const today = new Date();
  const todayMMDD = `${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const birthdayUsers = users
    .filter((u) => u.dateOfBirth)
    .map((u) => {
      const dob = new Date(u.dateOfBirth!);
      const mmdd = `${String(dob.getMonth() + 1).padStart(2, "0")}-${String(dob.getDate()).padStart(2, "0")}`;
      return {
        id: u.id,
        name: u.name,
        image: u.image,
        designation: u.designation,
        mmdd,
        isToday: mmdd === todayMMDD,
      };
    })
    .sort((a, b) => {
      // Sort: today first, then upcoming in order
      if (a.isToday && !b.isToday) return -1;
      if (!a.isToday && b.isToday) return 1;
      return a.mmdd.localeCompare(b.mmdd);
    })
    .slice(0, 8);

  return NextResponse.json(birthdayUsers);
}
