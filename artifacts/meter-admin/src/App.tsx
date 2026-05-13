import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";

// Pages
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import MetersPage from "@/pages/meters";
import MeterDetail from "@/pages/meter-detail";
import RechargesPage from "@/pages/recharges";
import UsersPage from "@/pages/users";
import AlertsPage from "@/pages/alerts";
import ProfilePage from "@/pages/profile";
import AcceptInvitePage from "@/pages/accept-invite";
import SettingsPage from "@/pages/settings";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/" component={Dashboard} />
      <Route path="/meters" component={MetersPage} />
      <Route path="/meters/:id" component={MeterDetail} />
      <Route path="/recharges" component={RechargesPage} />
      <Route path="/users" component={UsersPage} />
      <Route path="/alerts" component={AlertsPage} />
      <Route path="/profile" component={ProfilePage} />
      <Route path="/accept-invite" component={AcceptInvitePage} />
      <Route path="/settings" component={SettingsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {/* Important: base path is /admin/ as requested */}
        <WouterRouter base="/admin">
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
