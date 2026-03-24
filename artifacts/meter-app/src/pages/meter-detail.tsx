import { useGetMeter, useGetMeterStats, useGetMeterReadings, useGetRecharges } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useParams, Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from "@/components/ui-components";
import { formatCubicMeters, formatCurrency } from "@/lib/utils";
import { Zap, ArrowLeft, Calendar, Droplets, CreditCard, Activity } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function MeterDetail() {
  const { id } = useParams<{ id: string }>();
  const meterId = parseInt(id || "0", 10);
  const { authOptions } = useAuth();
  const [, setLocation] = useLocation();
  const [period, setPeriod] = useState<"hour" | "day" | "week" | "month">("day");

  const { data: meter, isLoading: loading1 } = useGetMeter(meterId, authOptions);
  const { data: stats, isLoading: loading2 } = useGetMeterStats(meterId, authOptions);
  const { data: readings, isLoading: loading3 } = useGetMeterReadings(meterId, { period, limit: 30 }, authOptions);
  const { data: recharges, isLoading: loading4 } = useGetRecharges({ meterId, limit: 5 }, authOptions);

  if (loading1 || loading2 || loading3 || loading4) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!meter) return <div className="text-center py-20 text-white">Meter not found</div>;

  const chartData = readings?.map(r => ({
    time: format(new Date(r.recordedAt), period === 'hour' ? 'HH:mm' : 'MMM dd'),
    consumption: Number(r.consumption)
  })).reverse() || [];

  return (
    <div className="space-y-6 pb-12">
      <Link href="/meters" className="inline-flex items-center text-sm text-muted-foreground hover:text-white transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Meters
      </Link>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 bg-[#0B1120]/50 p-6 rounded-2xl border border-white/5">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl md:text-4xl font-display font-bold text-white">{meter.location}</h1>
            <Badge variant={meter.status === 'active' ? 'success' : 'outline'} className="text-sm px-3 py-1">
              {meter.status.toUpperCase()}
            </Badge>
          </div>
          <p className="text-muted-foreground font-mono text-lg flex items-center gap-2">
             METER: {meter.meterNumber}
          </p>
        </div>
        
        <div className="flex gap-3 w-full md:w-auto">
          <Button onClick={() => setLocation(`/recharge?meter=${meter.meterNumber}`)} className="w-full md:w-auto">
            <Zap className="w-4 h-4 mr-2 fill-current" /> Recharge Meter
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-[#0B1120] border-white/10">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Current Balance</p>
                <p className="text-3xl font-display font-bold text-white text-glow">{formatCubicMeters(meter.balance)}</p>
              </div>
              <div className="p-3 bg-primary/10 rounded-xl">
                <Droplets className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-[#0B1120] border-white/10">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Today's Usage</p>
                <p className="text-3xl font-display font-bold text-white">{formatCubicMeters(stats?.todayConsumption)}</p>
              </div>
              <div className="p-3 bg-blue-500/10 rounded-xl">
                <Activity className="w-6 h-6 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#0B1120] border-white/10">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Monthly Avg / Day</p>
                <p className="text-3xl font-display font-bold text-white">{formatCubicMeters(stats?.averageDailyConsumption)}</p>
              </div>
              <div className="p-3 bg-emerald-500/10 rounded-xl">
                <Calendar className="w-6 h-6 text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#0B1120] border-white/10">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Total Recharges</p>
                <p className="text-3xl font-display font-bold text-white">{stats?.totalRecharges || 0}</p>
              </div>
              <div className="p-3 bg-amber-500/10 rounded-xl">
                <CreditCard className="w-6 h-6 text-amber-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 bg-[#0B1120] border-white/10">
          <CardHeader className="flex flex-row items-center justify-between border-b border-white/5 pb-4">
            <CardTitle className="text-white">Consumption History</CardTitle>
            <div className="flex bg-black/40 rounded-lg p-1 border border-white/5">
              {['hour', 'day', 'week', 'month'].map(p => (
                <button
                  key={p}
                  onClick={() => setPeriod(p as any)}
                  className={`px-4 py-1.5 rounded-md text-xs font-medium capitalize transition-all ${period === p ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:text-white'}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorConsumption" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="time" stroke="rgba(255,255,255,0.2)" fontSize={12} tickMargin={10} />
                  <YAxis stroke="rgba(255,255,255,0.2)" fontSize={12} tickFormatter={(val) => `${val}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0B1120', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                    itemStyle={{ color: '#fff' }}
                    formatter={(value: number) => [`${value} m³`, 'Consumption']}
                  />
                  <Area type="monotone" dataKey="consumption" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorConsumption)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#0B1120] border-white/10 flex flex-col">
          <CardHeader className="border-b border-white/5 pb-4">
            <CardTitle className="text-white">Recent Recharges</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 flex-1 flex flex-col">
            {recharges?.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm py-10">
                No recharges found
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {recharges?.map(r => (
                  <div key={r.id} className="py-4 flex justify-between items-center">
                    <div>
                      <div className="text-white font-medium">{formatCurrency(Number(r.amount))}</div>
                      <div className="text-xs text-muted-foreground">{format(new Date(r.createdAt), "MMM dd, yyyy HH:mm")}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-emerald-400 font-semibold">+{formatCubicMeters(r.units)}</div>
                      <Badge variant="outline" className="text-[10px] mt-1 capitalize border-white/10 text-muted-foreground">{r.paymentMethod.replace('_', ' ')}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Button variant="outline" className="w-full mt-auto mb-2 border-white/10 text-white hover:bg-white/5" onClick={() => setLocation(`/recharge?meter=${meter.meterNumber}`)}>
              Buy More Tokens
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
