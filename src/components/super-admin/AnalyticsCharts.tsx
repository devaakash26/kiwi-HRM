"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { Building2, Users, UserPlus, TrendingUp } from "lucide-react";

interface GrowthPoint {
  month: string;
  companies: number;
  hrAdmins: number;
  employees: number;
}

interface NamedValue {
  name: string;
  value: number;
}

interface TopCompany {
  name: string;
  employees: number;
}

interface Props {
  data: {
    growth: GrowthPoint[];
    sizeDistribution: NamedValue[];
    roleDistribution: NamedValue[];
    topCompaniesByTeam: TopCompany[];
    totals: {
      totalCompanies: number;
      totalUsers: number;
      newCompanies: number;
      newHRAdmins: number;
    };
  };
}

const INDIGO = "#4f46e5";
const VIOLET = "#8b5cf6";
const EMERALD = "#10b981";
const AMBER = "#f59e0b";
const SKY = "#0ea5e9";
const ROSE = "#f43f5e";

const PIE_COLORS = [INDIGO, VIOLET, EMERALD, AMBER, SKY, ROSE];

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  color,
}: {
  label: string;
  value: number;
  sub: string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center`}>
          <Icon size={18} className="text-white" />
        </div>
      </div>
      <p className="text-3xl font-bold text-gray-900 tabular-nums">{value.toLocaleString()}</p>
      <p className="text-sm text-gray-500 mt-1">{label}</p>
      <p className="text-xs text-emerald-600 font-medium mt-2">{sub}</p>
    </div>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6">
      <div className="mb-5">
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e5e7eb",
  fontSize: 12,
  boxShadow: "0 4px 16px rgba(0,0,0,0.06)",
};

export default function AnalyticsCharts({ data }: Props) {
  const { growth, sizeDistribution, roleDistribution, topCompaniesByTeam, totals } = data;

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total companies"
          value={totals.totalCompanies}
          sub={`+${totals.newCompanies} in last 6 months`}
          icon={Building2}
          color="bg-indigo-500"
        />
        <StatCard
          label="Total users"
          value={totals.totalUsers}
          sub="across all companies"
          icon={Users}
          color="bg-violet-500"
        />
        <StatCard
          label="HR admins onboarded"
          value={totals.newHRAdmins}
          sub="in last 6 months"
          icon={UserPlus}
          color="bg-emerald-500"
        />
        <StatCard
          label="Avg. monthly growth"
          value={Math.round(totals.newCompanies / 6)}
          sub="companies / month"
          icon={TrendingUp}
          color="bg-amber-500"
        />
      </div>

      {/* Growth trend */}
      <ChartCard
        title="Platform growth"
        subtitle="Companies onboarded, HR admins added, and employees joined — last 6 months"
      >
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={growth} margin={{ top: 4, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="gCompanies" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={INDIGO} stopOpacity={0.35} />
                <stop offset="95%" stopColor={INDIGO} stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="gHr" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={EMERALD} stopOpacity={0.35} />
                <stop offset="95%" stopColor={EMERALD} stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="gEmployees" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={SKY} stopOpacity={0.35} />
                <stop offset="95%" stopColor={SKY} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
            <Area type="monotone" dataKey="companies" name="Companies" stroke={INDIGO} fill="url(#gCompanies)" strokeWidth={2} />
            <Area type="monotone" dataKey="hrAdmins" name="HR Admins" stroke={EMERALD} fill="url(#gHr)" strokeWidth={2} />
            <Area type="monotone" dataKey="employees" name="Employees" stroke={SKY} fill="url(#gEmployees)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Role distribution */}
        <ChartCard title="User roles" subtitle="Breakdown of all platform users by role">
          {roleDistribution.length === 0 ? (
            <EmptyState />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={roleDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={92}
                  paddingAngle={3}
                >
                  {roleDistribution.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="#fff" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Company size distribution */}
        <ChartCard title="Companies by size" subtitle="Distribution of onboarded companies by headcount band">
          {sizeDistribution.length === 0 ? (
            <EmptyState />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={sizeDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={92}
                  paddingAngle={3}
                >
                  {sizeDistribution.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="#fff" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Top companies by team size */}
      <ChartCard title="Top companies by team size" subtitle="Companies with the most linked employees">
        {topCompaniesByTeam.length === 0 ? (
          <EmptyState />
        ) : (
          <ResponsiveContainer width="100%" height={Math.max(220, topCompaniesByTeam.length * 48)}>
            <BarChart data={topCompaniesByTeam} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="name"
                width={140}
                tick={{ fontSize: 12, fill: "#374151" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f8f9ff" }} />
              <Bar dataKey="employees" name="Employees" fill={INDIGO} radius={[0, 8, 8, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartCard>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="h-[260px] flex items-center justify-center text-sm text-gray-400">
      Not enough data yet
    </div>
  );
}
