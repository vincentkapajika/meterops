import { useGetMeters, useGetAlerts, useGetRecharges } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, Badge, Button, MotionCard } from "@/components/ui-components";
import { formatCubicMeters, cn, formatCurrency } from "@/lib/utils";
import { Zap, AlertTriangle, Droplet, ArrowRight, PlusCircle, Activity, RefreshCw, Receipt, CheckCircle2, XCircle, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";

export default function Dashboard() {
  const { authOptions } = useAuth();
  const [, setLocation] = useLocation();

  const {
    data: meters,
    isLoading: loadingMeters,
    isFetching: fetchingMeters,
    refetch: refetchMeters,
  } = useGetMeters(undefined, {
    ...authOptions,
    query: { refetchInterval: 30_000, refetchOnWindowFocus: true },
  });

  const { data: alerts, refetch: refetchAlerts } = useGetAlerts({
    ...authOptions,
    query: { refetchInterval: 30_000, refetchOnWindowFocus: true },
  });

  const { data: recentRecharges, refetch: refetchRecharges } = useGetRecharges({ limit: 5 }, {
    ...authOptions,
    query: { refetchInterval: 20_000, refetchOnWindowFocus: true },
  });

  function handleRefresh() {
    refetchMeters();
    refetchAlerts();
    refetchRecharges();
  }

  const activeAlerts = alerts?.filter(a => a.isActive) || [];
  const totalBalance = meters?.reduce((acc, m) => acc + Number(m.balance), 0) || 0;
  const activeMeters = meters?.filter(m => m.status === 'active').length || 0;
  const metersInError = meters?.filter(m => m.status === 'error').length || 0;

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } },
  };

  if (loadingMeters) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-white tracking-tight">Overview</h1>
          <p className="text-muted-foreground mt-1">Monitor and manage your water consumption</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={fetchingMeters}
            className="gap-2 border-white/10 text-muted-foreground hover:text-white"
          >
            <RefreshCw className={cn("w-4 h-4", fetchingMeters && "animate-spin")} />
            Refresh
          </Button>
          <Button onClick={() => setLocation("/recharge")} className="gap-2 shadow-primary/20">
            <Zap className="w-4 h-4 fill-current" /> Fast Recharge
          </Button>
        </div>
      </div>

      {activeAlerts.length > 0 && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-destructive/10 border border-destructive/30 rounded-2xl p-4 flex items-start gap-4">
          <div className="bg-destructive/20 p-2 rounded-full mt-1">
            <AlertTriangle className="w-5 h-5 text-destructive" />
          </div>
          <div>
            <h3 className="text-destructive font-semibold">Action Required ({activeAlerts.length})</h3>
            <p className="text-sm text-destructive/80 mt-1">{activeAlerts[0].message} {activeAlerts.length > 1 ? `and ${activeAlerts.length - 1} more.` : ''}</p>
          </div>
        </motion.div>
      )}

      <motion.div variants={containerVariants} initial="hidden" animate="show" className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MotionCard variants={itemVariants} className="bg-gradient-to-br from-[#0B1120] to-[#111827] border-white/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-10">
            <Droplet className="w-24 h-24 text-primary" />
          </div>
          <CardHeader>
            <CardTitle className="text-muted-foreground text-sm font-medium">Total Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-white font-display mb-2 text-glow">{formatCubicMeters(totalBalance)}</div>
            <p className="text-sm text-emerald-400 font-medium">Across {meters?.length || 0} meters</p>
          </CardContent>
        </MotionCard>

        <MotionCard variants={itemVariants} className="bg-gradient-to-br from-[#0B1120] to-[#111827] border-white/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-10">
            <Activity className="w-24 h-24 text-emerald-500" />
          </div>
          <CardHeader>
            <CardTitle className="text-muted-foreground text-sm font-medium">Active Meters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-white font-display mb-2">{activeMeters}</div>
            <p className="text-sm text-muted-foreground font-medium">Currently online</p>
          </CardContent>
        </MotionCard>

        <MotionCard variants={itemVariants} className="bg-gradient-to-br from-[#0B1120] to-[#111827] border-white/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-5">
            <AlertTriangle className="w-24 h-24 text-destructive" />
          </div>
          <CardHeader>
            <CardTitle className="text-muted-foreground text-sm font-medium">Issues</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-white font-display mb-2">{metersInError}</div>
            <p className="text-sm text-muted-foreground font-medium">Meters requiring attention</p>
          </CardContent>
        </MotionCard>
      </motion.div>

      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-display font-bold text-white">Your Meters</h2>
          <Link href="/meters" className="text-sm text-primary hover:text-primary-foreground font-medium flex items-center gap-1">
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {!meters || meters.length === 0 ? (
          <Card className="p-12 text-center border-dashed border-2 border-white/10 bg-transparent">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
              <PlusCircle className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No meters found</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">You don't have any meters assigned to your account yet. Contact support if you believe this is an error.</p>
            <Button variant="outline" onClick={handleRefresh} className="gap-2 border-white/10">
              <RefreshCw className={cn("w-4 h-4", fetchingMeters && "animate-spin")} />
              Check again
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {meters.slice(0, 3).map((meter, i) => (
              <motion.div
                key={meter.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="hover:-translate-y-1 transition-all duration-300 hover:shadow-2xl hover:shadow-primary/5 hover:border-white/10 group cursor-pointer" onClick={() => setLocation(`/meters/${meter.id}`)}>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-lg text-white group-hover:text-primary transition-colors">{meter.location}</CardTitle>
                    <Badge variant={
                      meter.status === 'active' ? 'success' :
                      meter.status === 'error' ? 'destructive' :
                      meter.status === 'disconnected' ? 'warning' : 'outline'
                    }>
                      {meter.status.toUpperCase()}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <div className="text-sm text-muted-foreground mb-4 font-mono">{meter.meterNumber}</div>
                    <div className="space-y-4">
                      <div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Current Balance</div>
                        <div className="text-2xl font-bold text-white">{formatCubicMeters(meter.balance)}</div>
                      </div>
                      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-1000",
                            Number(meter.balance) < 5 ? "bg-destructive" : Number(meter.balance) < 20 ? "bg-amber-400" : "bg-emerald-400"
                          )}
                          style={{ width: `${Math.min(100, (Number(meter.balance) / 100) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Transactions */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-display font-bold text-white flex items-center gap-3">
            <Receipt className="w-6 h-6 text-primary" /> Recent Transactions
          </h2>
          <Link href="/recharge" className="text-sm text-primary hover:text-primary-foreground font-medium flex items-center gap-1">
            New Recharge <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {!recentRecharges || recentRecharges.length === 0 ? (
          <Card className="p-8 text-center border-dashed border-2 border-white/10 bg-transparent">
            <Receipt className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">No transactions yet. Recharge a meter to get started.</p>
          </Card>
        ) : (
          <Card className="overflow-hidden border-white/5 bg-[#0B1120]/60 backdrop-blur-md">
            <div className="divide-y divide-white/5">
              {recentRecharges.map((r) => (
                <div key={r.id} className="flex items-center justify-between px-5 py-4 hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-9 h-9 rounded-full flex items-center justify-center shrink-0",
                      r.paymentStatus === 'completed' ? "bg-emerald-500/15 text-emerald-400" :
                      r.paymentStatus === 'failed' ? "bg-destructive/15 text-destructive" : "bg-amber-500/15 text-amber-400"
                    )}>
                      {r.paymentStatus === 'completed' ? <CheckCircle2 className="w-4 h-4" /> :
                       r.paymentStatus === 'failed' ? <XCircle className="w-4 h-4" /> :
                       <Clock className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-white font-mono">{r.meterNumber}</div>
                      <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
                        <span className="capitalize">{r.paymentMethod.replace('_', ' ')}</span>
                        <span>·</span>
                        <span>{format(new Date(r.createdAt), "MMM d, HH:mm")}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-white">{formatCurrency(r.amount)}</div>
                    <div className="text-xs text-emerald-400 mt-0.5">{r.paymentStatus === 'completed' ? `+${Number(r.units).toFixed(3)} m³` : r.paymentStatus}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
