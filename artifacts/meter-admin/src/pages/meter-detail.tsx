import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetMeter, useGetMeterStats, useGetMeterReadings, useGetUsers, useAssignMeter, useClearMeterError, useUpdateMeter } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatUnits } from "@/lib/utils";
import { ArrowLeft, AlertTriangle, Zap, Activity, ShieldCheck, User as UserIcon } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function MeterDetail() {
  const { id } = useParams();
  const meterId = parseInt(id || "0");
  const { apiConfig } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: meter, isLoading: meterLoading } = useGetMeter(meterId, apiConfig);
  const { data: stats } = useGetMeterStats(meterId, apiConfig);
  const { data: readings } = useGetMeterReadings(meterId, { period: 'week' }, apiConfig);
  const { data: users } = useGetUsers(apiConfig);

  const { mutateAsync: assignMeter, isPending: isAssigning } = useAssignMeter(apiConfig);
  const { mutateAsync: clearError, isPending: isClearing } = useClearMeterError(apiConfig);
  const { mutateAsync: updateMeter, isPending: isUpdating } = useUpdateMeter(apiConfig);

  const [assignUserId, setAssignUserId] = useState<string>("");
  const [isAssignOpen, setIsAssignOpen] = useState(false);

  if (meterLoading || !meter) {
    return (
      <AdminLayout>
        <div className="animate-pulse space-y-8">
          <div className="h-8 w-64 bg-muted rounded"></div>
        </div>
      </AdminLayout>
    );
  }

  const handleAssign = async () => {
    try {
      await assignMeter({ meterId, data: { userId: assignUserId ? parseInt(assignUserId) : null } });
      toast({ title: "Success", description: "Meter assignment updated." });
      setIsAssignOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/meters", meterId] });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  const handleClearError = async () => {
    try {
      await clearError({ meterId });
      toast({ title: "Error Cleared", description: "Meter state reset to inactive/active." });
      queryClient.invalidateQueries({ queryKey: ["/api/meters", meterId] });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  const handleToggleStatus = async () => {
    const newStatus = meter.status === 'active' ? 'disconnected' : 'active';
    try {
      await updateMeter({ meterId, data: { status: newStatus } });
      toast({ title: "Status Updated", description: `Meter is now ${newStatus}.` });
      queryClient.invalidateQueries({ queryKey: ["/api/meters", meterId] });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  const chartData = readings?.map(r => ({
    time: format(new Date(r.recordedAt), 'MMM d, ha'),
    consumption: r.consumption
  })).reverse() || [];

  return (
    <AdminLayout>
      <div className="mb-6 flex items-center gap-4">
        <Link href="/meters">
          <Button variant="ghost" size="icon" className="rounded-full bg-muted/50 hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-3">
            {meter.meterNumber}
            <Badge variant={
              meter.status === 'active' ? 'success' : 
              meter.status === 'error' ? 'destructive' : 
              meter.status === 'disconnected' ? 'warning' : 'secondary'
            } className="capitalize text-sm px-3">
              {meter.status}
            </Badge>
          </h1>
          <p className="text-muted-foreground text-sm">{meter.location}</p>
        </div>
      </div>

      {meter.status === 'error' && (
        <Card className="mb-8 border-destructive bg-destructive/10">
          <CardContent className="p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-destructive/20 rounded-full text-destructive">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-destructive">Hardware Error Detected</h3>
                <p className="text-sm text-destructive/80 mt-1">Code: {meter.errorCode || 'UNKNOWN'} - {meter.errorMessage || 'Please inspect hardware.'}</p>
              </div>
            </div>
            <Button variant="destructive" onClick={handleClearError} disabled={isClearing}>
              {isClearing ? "Clearing..." : "Clear Error State"}
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-primary/10 text-primary rounded-xl"><Zap className="w-6 h-6" /></div>
              <div>
                <p className="text-sm text-muted-foreground font-medium">Current Balance</p>
                <h3 className="text-2xl font-bold font-mono">{formatUnits(meter.balance)}</h3>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="w-full text-xs h-8" onClick={handleToggleStatus} disabled={isUpdating}>
                {meter.status === 'active' ? 'Disconnect Power' : 'Activate Power'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-secondary text-secondary-foreground rounded-xl"><Activity className="w-6 h-6" /></div>
              <div>
                <p className="text-sm text-muted-foreground font-medium">Total Consumption</p>
                <h3 className="text-2xl font-bold font-mono">{formatUnits(meter.totalConsumption)}</h3>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Today: {formatUnits(stats?.todayConsumption || 0)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-muted text-foreground rounded-xl"><UserIcon className="w-6 h-6" /></div>
              <div>
                <p className="text-sm text-muted-foreground font-medium">Assigned Customer</p>
                <h3 className="text-lg font-bold truncate max-w-[150px]">{meter.userName || 'Unassigned'}</h3>
              </div>
            </div>
            <Dialog open={isAssignOpen} onOpenChange={setIsAssignOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full text-xs h-8">Change Assignment</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Assign Meter to Customer</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <select 
                    className="w-full h-10 rounded-lg border border-border bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-ring"
                    value={assignUserId}
                    onChange={(e) => setAssignUserId(e.target.value)}
                  >
                    <option value="">-- Unassigned --</option>
                    {users?.map(u => (
                      <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                    ))}
                  </select>
                  <Button onClick={handleAssign} className="w-full" disabled={isAssigning}>Save Assignment</Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Consumption History (Week)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCons" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))' }} minTickGap={30} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                  itemStyle={{ color: 'hsl(var(--primary))' }}
                />
                <Area type="monotone" dataKey="consumption" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#colorCons)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
