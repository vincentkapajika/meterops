import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetAdminStats } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Zap, Users, AlertTriangle, ArrowUpRight, DollarSign } from "lucide-react";
import { formatCurrency, formatUnits } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { format } from "date-fns";
import { Link } from "wouter";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { apiConfig } = useAuth();
  const { data: stats, isLoading } = useGetAdminStats(apiConfig);

  if (isLoading || !stats) {
    return (
      <AdminLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-8 w-64 bg-muted rounded"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-muted rounded-xl"></div>)}
          </div>
        </div>
      </AdminLayout>
    );
  }

  const COLORS = ['#06b6d4', '#fb3a5d', '#3f3f46', '#22c55e'];

  // Mock revenue chart data based on stats
  const revenueData = [
    { name: 'Week 1', revenue: stats.totalRevenueMonth * 0.2 },
    { name: 'Week 2', revenue: stats.totalRevenueMonth * 0.3 },
    { name: 'Week 3', revenue: stats.totalRevenueMonth * 0.25 },
    { name: 'Week 4', revenue: stats.totalRevenueMonth * 0.25 },
  ];

  const pieData = stats.meterStatusBreakdown.map(s => ({
    name: s.status,
    value: s.count
  }));

  const statCards = [
    { title: "Total Revenue (Month)", value: formatCurrency(stats.totalRevenueMonth), icon: DollarSign, trend: "+12.5%", color: "text-primary" },
    { title: "Active Meters", value: stats.activeMeters.toString(), icon: Activity, trend: `of ${stats.totalMeters}`, color: "text-success" },
    { title: "Meters in Error", value: stats.errorMeters.toString(), icon: AlertTriangle, trend: "Requires attention", color: "text-destructive" },
    { title: "Total Users", value: stats.totalUsers.toString(), icon: Users, trend: "+4 this week", color: "text-muted-foreground" },
  ];

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold tracking-tight">Overview</h1>
        <p className="text-muted-foreground mt-1">Platform performance and meter network status.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <Card className="hover:border-border/80 transition-colors">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                  <div className={`p-2 rounded-lg bg-muted/50 ${stat.color}`}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                </div>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-3xl font-bold font-mono">{stat.value}</h3>
                  <span className="text-xs text-muted-foreground font-medium">{stat.trend}</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Revenue Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(val) => `$${val}`} />
                  <RechartsTooltip 
                    cursor={{ fill: 'hsl(var(--muted))' }}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                  />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Meter Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    innerRadius={80}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-3xl font-bold font-mono">{stats.totalMeters}</span>
                <span className="text-xs text-muted-foreground">Total</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between p-6 border-b border-border/50">
          <CardTitle>Recent Recharges</CardTitle>
          <Link href="/recharges" className="text-sm text-primary flex items-center gap-1 hover:underline">
            View All <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/30 text-muted-foreground uppercase">
              <tr>
                <th className="px-6 py-4 font-medium">Meter</th>
                <th className="px-6 py-4 font-medium">Amount</th>
                <th className="px-6 py-4 font-medium">Units</th>
                <th className="px-6 py-4 font-medium">Method</th>
                <th className="px-6 py-4 font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {stats.recentRecharges.slice(0, 5).map((r) => (
                <tr key={r.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-6 py-4 font-mono text-foreground">{r.meterNumber}</td>
                  <td className="px-6 py-4 font-medium text-success">{formatCurrency(r.amount)}</td>
                  <td className="px-6 py-4 text-muted-foreground">{formatUnits(r.units)}</td>
                  <td className="px-6 py-4">
                    <Badge variant="outline" className="capitalize">
                      {r.paymentMethod.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {format(new Date(r.createdAt), "MMM d, HH:mm")}
                  </td>
                </tr>
              ))}
              {stats.recentRecharges.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                    No recent recharges.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </AdminLayout>
  );
}
