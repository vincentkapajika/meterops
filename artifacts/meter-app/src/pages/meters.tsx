import { useGetMeters } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, Badge, Input } from "@/components/ui-components";
import { formatCubicMeters } from "@/lib/utils";
import { Search, MapPin, Hash } from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";

export default function Meters() {
  const { authOptions } = useAuth();
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  
  const { data: meters, isLoading } = useGetMeters(undefined, {
    ...authOptions,
    query: { refetchInterval: 30_000, refetchOnWindowFocus: true },
  });

  const filteredMeters = meters?.filter(m => 
    m.meterNumber.toLowerCase().includes(search.toLowerCase()) || 
    m.location.toLowerCase().includes(search.toLowerCase())
  ) || [];

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-white tracking-tight">My Meters</h1>
          <p className="text-muted-foreground mt-1">Manage and track all your water meters</p>
        </div>
        
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search location or number..." 
            className="pl-9 bg-white/5 border-white/10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredMeters.map((meter, i) => (
          <motion.div 
            key={meter.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card 
              className="hover:border-primary/50 cursor-pointer transition-all duration-300 bg-[#0B1120] border-white/10 overflow-hidden group"
              onClick={() => setLocation(`/meters/${meter.id}`)}
            >
              <div className="h-2 w-full bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start mb-2">
                  <Badge variant={
                    meter.status === 'active' ? 'success' : 
                    meter.status === 'error' ? 'destructive' : 
                    meter.status === 'disconnected' ? 'warning' : 'outline'
                  }>
                    {meter.status.toUpperCase()}
                  </Badge>
                  {meter.errorCode && (
                    <Badge variant="destructive" className="bg-destructive/10">Err: {meter.errorCode}</Badge>
                  )}
                </div>
                <CardTitle className="text-xl text-white flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-primary" />
                  {meter.location}
                </CardTitle>
                <div className="flex items-center gap-2 text-sm font-mono text-muted-foreground mt-1">
                  <Hash className="w-3 h-3" />
                  {meter.meterNumber}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                  <div>
                    <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Balance</div>
                    <div className={`text-xl font-bold ${Number(meter.balance) < 10 ? 'text-amber-400' : 'text-white'}`}>
                      {formatCubicMeters(meter.balance)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">Total Usage</div>
                    <div className="text-xl font-bold text-white">{formatCubicMeters(meter.totalConsumption)}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {filteredMeters.length === 0 && (
        <div className="text-center py-20 text-muted-foreground">
          No meters found matching "{search}"
        </div>
      )}
    </div>
  );
}
