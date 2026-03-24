import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetAlerts, useDeleteAlert } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Bell, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function AlertsPage() {
  const { apiConfig } = useAuth();
  const { data: alerts, isLoading } = useGetAlerts(apiConfig);
  const { mutateAsync: deleteAlert, isPending } = useDeleteAlert(apiConfig);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleDelete = async (id: number) => {
    try {
      await deleteAlert({ alertId: id });
      toast({ title: "Alert Dismissed", description: "The alert has been removed." });
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
    } catch (e) {
      toast({ title: "Error", description: "Failed to delete alert", variant: "destructive" });
    }
  };

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold tracking-tight">System Alerts</h1>
        <p className="text-muted-foreground mt-1">Active notifications and hardware warnings.</p>
      </div>

      <div className="grid gap-4">
        {isLoading ? (
          <div className="h-24 bg-muted rounded-xl animate-pulse" />
        ) : alerts?.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground border border-dashed border-border rounded-xl">
            <Bell className="w-8 h-8 mx-auto mb-3 opacity-50" />
            <p>No active alerts. System is running smoothly.</p>
          </div>
        ) : (
          alerts?.map((alert) => (
            <Card key={alert.id} className="border-l-4 overflow-hidden" style={{ borderLeftColor: alert.type === 'error' ? 'hsl(var(--destructive))' : 'hsl(var(--warning))' }}>
              <div className="p-4 flex items-start sm:items-center justify-between flex-col sm:flex-row gap-4 bg-muted/5">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <Badge variant="outline" className="font-mono bg-background">{alert.meterNumber}</Badge>
                    <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                      {alert.type.replace('_', ' ')}
                    </span>
                    {alert.triggeredAt && (
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(alert.triggeredAt), "MMM d, HH:mm")}
                      </span>
                    )}
                  </div>
                  <p className="text-foreground font-medium">{alert.message}</p>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => handleDelete(alert.id)}
                  disabled={isPending}
                  className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="w-4 h-4 mr-2" /> Dismiss
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>
    </AdminLayout>
  );
}
