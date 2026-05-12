import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetRecharges } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatUnits } from "@/lib/utils";
import { format } from "date-fns";

export default function RechargesPage() {
  const { apiConfig } = useAuth();
  const { data: recharges, isLoading } = useGetRecharges({ limit: 100 }, {
    ...apiConfig,
    query: { refetchInterval: 20_000, refetchOnWindowFocus: true },
  });

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold tracking-tight">Recharge History</h1>
        <p className="text-muted-foreground mt-1">Log of all meter top-ups across the platform.</p>
      </div>

      <Card className="overflow-hidden border-border/50">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/30 text-muted-foreground uppercase text-xs">
              <tr>
                <th className="px-6 py-4 font-medium">Date</th>
                <th className="px-6 py-4 font-medium">Meter</th>
                <th className="px-6 py-4 font-medium">Amount</th>
                <th className="px-6 py-4 font-medium">Units Credited</th>
                <th className="px-6 py-4 font-medium">Method</th>
                <th className="px-6 py-4 font-medium">Token</th>
                <th className="px-6 py-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-muted-foreground">Loading recharges...</td>
                </tr>
              ) : recharges?.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-muted-foreground">No recharges found.</td>
                </tr>
              ) : (
                recharges?.map((recharge) => (
                  <tr key={recharge.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-6 py-4 text-muted-foreground whitespace-nowrap">
                      {format(new Date(recharge.createdAt), "MMM d, yyyy HH:mm")}
                    </td>
                    <td className="px-6 py-4 font-mono">{recharge.meterNumber}</td>
                    <td className="px-6 py-4 font-medium text-success">{formatCurrency(recharge.amount)}</td>
                    <td className="px-6 py-4">{formatUnits(recharge.units)}</td>
                    <td className="px-6 py-4">
                      <span className="capitalize text-muted-foreground">{recharge.paymentMethod.replace('_', ' ')}</span>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs tracking-wider">{recharge.token}</td>
                    <td className="px-6 py-4">
                      <Badge variant={recharge.paymentStatus === 'completed' ? 'success' : recharge.paymentStatus === 'failed' ? 'destructive' : 'warning'}>
                        {recharge.paymentStatus}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </AdminLayout>
  );
}
