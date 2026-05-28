import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Activity, LayoutDashboard, Zap, LogOut, Menu, X, Bell, UserCog, Settings2 } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useGetAlerts } from "@workspace/api-client-react";
import { Button } from "./ui-components";
import { motion, AnimatePresence } from "framer-motion";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { logout, authOptions, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: alerts } = useGetAlerts(authOptions);

  const activeAlertsCount = alerts?.filter(a => a.isActive)?.length || 0;

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/meters", label: "My Meters", icon: Activity },
    { href: "/recharge", label: "Recharge", icon: Zap },
    { href: "/settings", label: "Settings", icon: Settings2 },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row overflow-hidden relative">
      {/* Abstract Background Elements */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/5 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/5 blur-[120px]" />
      </div>

      {/* Sidebar Desktop */}
      <aside className="hidden md:flex w-72 flex-col bg-[#0B1120]/80 backdrop-blur-xl border-r border-white/5 z-10 relative">
        <div className="p-8 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center shadow-lg shadow-primary/20">
            <Zap className="text-white w-5 h-5" />
          </div>
          <span className="font-display font-bold text-xl tracking-wide text-white">Meter<span className="text-primary">Pro</span></span>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {navItems.map((item) => {
            const isActive = location === item.href || (location.startsWith(item.href) && item.href !== "/dashboard");
            return (
              <Link key={item.href} href={item.href} className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group",
                isActive 
                  ? "bg-primary/10 text-primary border border-primary/20 shadow-inner" 
                  : "text-muted-foreground hover:text-white hover:bg-white/5 border border-transparent"
              )}>
                <item.icon className={cn("w-5 h-5 transition-transform duration-200", isActive ? "scale-110" : "group-hover:scale-110")} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-6 border-t border-white/5">
          <Link href="/profile">
            <div className="flex items-center gap-3 mb-4 px-3 py-3 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/10 transition-all cursor-pointer group">
              <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center border border-white/20 group-hover:border-primary/40 transition-colors">
                <span className="text-sm font-bold">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.name || 'My Account'}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email || ''}</p>
              </div>
              <UserCog className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
            </div>
          </Link>
          <Button variant="outline" className="w-full justify-start text-muted-foreground hover:text-white border-white/10" onClick={logout}>
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between p-4 bg-[#0B1120]/90 backdrop-blur-xl border-b border-white/5 z-20 sticky top-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center">
            <Zap className="text-white w-4 h-4" />
          </div>
          <span className="font-display font-bold text-lg text-white">MeterPro</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Bell className="w-5 h-5 text-muted-foreground" />
            {activeAlertsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-destructive rounded-full border-2 border-[#0B1120]"></span>
            )}
          </div>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-white p-1">
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden absolute top-[73px] left-0 right-0 bg-[#0B1120]/95 backdrop-blur-3xl border-b border-white/10 z-20 shadow-2xl"
          >
            <nav className="p-4 flex flex-col gap-2">
              {navItems.map((item) => {
                const isActive = location === item.href;
                return (
                  <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)} className={cn(
                    "flex items-center gap-3 px-4 py-4 rounded-xl text-base font-medium",
                    isActive ? "bg-primary/20 text-primary" : "text-muted-foreground"
                  )}>
                    <item.icon className="w-5 h-5" />
                    {item.label}
                  </Link>
                );
              })}
              <button onClick={() => { logout(); setMobileMenuOpen(false); }} className="flex items-center gap-3 px-4 py-4 rounded-xl text-base font-medium text-destructive mt-2 bg-destructive/10">
                <LogOut className="w-5 h-5" />
                Sign Out
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto z-10 relative">
        <div className="max-w-7xl mx-auto p-4 md:p-8">
          {/* Top Bar for Desktop */}
          <div className="hidden md:flex justify-end mb-8">
             <div className="flex items-center gap-4 bg-white/5 border border-white/10 px-4 py-2 rounded-full backdrop-blur-md">
                <Bell className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium text-muted-foreground">
                  {activeAlertsCount} Active Alerts
                </span>
             </div>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
