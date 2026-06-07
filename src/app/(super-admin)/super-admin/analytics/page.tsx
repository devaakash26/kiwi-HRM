import { getDataSource } from "@/lib/db/data-source";
import { User, Role } from "@/lib/db/entities/User";
import { Company } from "@/lib/db/entities/Company";
import { MoreThanOrEqual } from "typeorm";
import AnalyticsCharts from "@/components/super-admin/AnalyticsCharts";

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function lastMonths(n: number) {
  const months: { key: string; label: string; date: Date }[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: `${MONTH_LABELS[d.getMonth()]} ${d.getFullYear()}`,
      date: d,
    });
  }
  return months;
}

function bucketByMonth(items: { createdAt: Date }[], months: { key: string }[]) {
  const counts = Object.fromEntries(months.map((m) => [m.key, 0])) as Record<string, number>;
  for (const item of items) {
    const key = `${item.createdAt.getFullYear()}-${item.createdAt.getMonth()}`;
    if (key in counts) counts[key] += 1;
  }
  return months.map((m) => counts[m.key]);
}

async function getAnalyticsData() {
  const ds = await getDataSource();
  const userRepo = ds.getRepository(User);
  const companyRepo = ds.getRepository(Company);

  const months = lastMonths(6);
  const since = months[0].date;

  const [
    companiesSince,
    hrAdminsSince,
    employeesSince,
    sizeCounts,
    roleCounts,
    topCompanies,
    totalCompanies,
    totalUsers,
  ] = await Promise.all([
    companyRepo.find({ where: { createdAt: MoreThanOrEqual(since) }, select: { createdAt: true } }),
    userRepo.find({ where: { role: Role.ADMIN, createdAt: MoreThanOrEqual(since) }, select: { createdAt: true } }),
    userRepo.find({ where: { role: Role.USER, createdAt: MoreThanOrEqual(since) }, select: { createdAt: true } }),
    companyRepo
      .createQueryBuilder("c")
      .select("c.size", "size")
      .addSelect("COUNT(*)", "count")
      .groupBy("c.size")
      .getRawMany<{ size: string | null; count: string }>(),
    userRepo
      .createQueryBuilder("u")
      .select("u.role", "role")
      .addSelect("COUNT(*)", "count")
      .groupBy("u.role")
      .getRawMany<{ role: string; count: string }>(),
    companyRepo
      .createQueryBuilder("c")
      .leftJoin("c.users", "u")
      .select("c.name", "name")
      .addSelect("COUNT(u.id)", "count")
      .groupBy("c.id")
      .orderBy("count", "DESC")
      .addOrderBy("c.name", "ASC")
      .limit(6)
      .getRawMany<{ name: string; count: string }>(),
    companyRepo.count(),
    userRepo.count(),
  ]);

  const companyCounts = bucketByMonth(companiesSince, months);
  const hrAdminCounts = bucketByMonth(hrAdminsSince, months);
  const employeeCounts = bucketByMonth(employeesSince, months);

  const growth = months.map((m, i) => ({
    month: m.label,
    companies: companyCounts[i],
    hrAdmins: hrAdminCounts[i],
    employees: employeeCounts[i],
  }));

  const sizeDistribution = sizeCounts
    .filter((s) => s.size)
    .map((s) => ({ name: s.size as string, value: Number(s.count) }));

  const ROLE_LABELS: Record<string, string> = {
    SUPER_ADMIN: "Super Admins",
    ADMIN: "HR Admins",
    USER: "Employees",
  };
  const roleDistribution = roleCounts.map((r) => ({
    name: ROLE_LABELS[r.role] ?? r.role,
    value: Number(r.count),
  }));

  const topCompaniesByTeam = topCompanies.map((c) => ({
    name: c.name,
    employees: Number(c.count),
  }));

  return {
    growth,
    sizeDistribution,
    roleDistribution,
    topCompaniesByTeam,
    totals: {
      totalCompanies,
      totalUsers,
      newCompanies: companyCounts.reduce((a, b) => a + b, 0),
      newHRAdmins: hrAdminCounts.reduce((a, b) => a + b, 0),
    },
  };
}

export const metadata = { title: "Analytics — KiwiHR Super Admin" };

export default async function AnalyticsPage() {
  const data = await getAnalyticsData();

  return (
    <div className="min-h-full bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-8 h-16 flex items-center">
        <div>
          <h1 className="text-base font-semibold text-gray-900">Analytics</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Platform growth — companies onboarded, HR admins, and employees over time
          </p>
        </div>
      </header>
      <div className="px-8 py-8 max-w-7xl mx-auto">
        <AnalyticsCharts data={data} />
      </div>
    </div>
  );
}
