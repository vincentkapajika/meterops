import { useState } from "react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetMeters, useCreateMeter, useUsers } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, ExternalLink, AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { formatUnits } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const createSchema = z.object({
  meterNumber: z.string().min(5),
  location: z.string().min(2),
});

export default function MetersPage() {
  const { apiConfig } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const { data: meters, isLoading } = useGetMeters({}, apiConfig);
  const { mutateAsync: createMeter, isPending: isCreating } = useCreateMeter(apiConfig);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm({
    resolver: zodResolver(createSchema),
    defaultValues: { meterNumber: "", location: "" }
  });

  const filteredMeters = meters?.filter(m => 
    m.meterNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.location.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const onSubmit = async (data: any) => {
    try {
      await createMeter({ data });
      toast({ title: "Success", description: "Meter registered successfully." });
      setIsDialogOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/meters"] });
    } catch (e: any) {
      toast({ title: "Error", description: e.message || "Failed to create meter.", variant: "destructive" });
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Meter Management</h1>
          <p className="text-muted-foreground mt-1">Monitor and manage all hardware units.</p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Register Meter
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Register New Meter</DialogTitle>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Meter Number</label>
                <Input {...form.register("meterNumber")} placeholder="e.g. MTR-84920" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Location</label>
                <Input {...form.register("location")} placeholder="e.g. Building A, Floor 2" />
              </div>
              <Button type="submit" className="w-full" disabled={isCreating}>
                {isCreating ? "Registering..." : "Register Meter"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="overflow-hidden border-border/50">
        <div className="p-4 border-b border-border/50 bg-muted/10">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search by number or location..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 bg-background"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/30 text-muted-foreground uppercase text-xs">
              <tr>
                <th className="px-6 py-4 font-medium">Meter Number</th>
                <th className="px-6 py-4 font-medium">Location</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Balance</th>
                <th className="px-6 py-4 font-medium">Assigned User</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">Loading meters...</td>
                </tr>
              ) : filteredMeters.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">No meters found.</td>
                </tr>
              ) : (
                filteredMeters.map((meter) => (
                  <tr key={meter.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-6 py-4 font-mono font-medium flex items-center gap-2">
                      {meter.meterNumber}
                      {meter.status === 'error' && <AlertCircle className="w-4 h-4 text-destructive" />}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{meter.location}</td>
                    <td className="px-6 py-4">
                      <Badge variant={
                        meter.status === 'active' ? 'success' : 
                        meter.status === 'error' ? 'destructive' : 
                        meter.status === 'disconnected' ? 'warning' : 'secondary'
                      } className="capitalize">
                        {meter.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 font-mono">{formatUnits(meter.balance)}</td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {meter.userName || <span className="text-muted-foreground/50 italic">Unassigned</span>}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link href={`/meters/${meter.id}`}>
                        <Button variant="ghost" size="sm" className="gap-2">
                          View <ExternalLink className="w-4 h-4" />
                        </Button>
                      </Link>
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
