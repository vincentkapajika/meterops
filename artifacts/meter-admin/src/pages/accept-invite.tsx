import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Hexagon, User, Lock, CheckCircle2, Loader2, AlertCircle, Shield, ShoppingBag } from "lucide-react";

interface InviteDetails {
  email: string;
  role: string;
  privileges: Record<string, boolean>;
  invitedBy: string;
  expiresAt: string;
}

const PRIVILEGE_LABELS: Record<string, string> = {
  canViewMeters: "View Meters", canManageMeters: "Manage Meters",
  canViewRecharges: "View Recharges", canManageRecharges: "Process Recharges",
  canViewUsers: "View Users", canManageUsers: "Manage Users",
  canViewAlerts: "View Alerts", canManageAlerts: "Manage Alerts",
};

export default function AcceptInvitePage() {
  const [, setLocation] = useLocation();
  const token = new URLSearchParams(window.location.search).get("token") ?? "";

  const [invite, setInvite] = useState<InviteDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) { setError("No invitation token provided."); setLoading(false); return; }
    fetch(`/api/auth/invite/${token}`)
      .then(async res => {
        if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
        return res.json();
      })
      .then(data => { setInvite(data); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) { setError("Passwords do not match"); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters"); return; }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/accept-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name, password }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
      setSuccess(true);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary border border-primary/30">
              <Hexagon className="w-6 h-6" />
            </div>
            <span className="font-bold text-xl text-foreground">MeterOps</span>
          </div>
        </div>

        {loading && (
          <Card>
            <CardContent className="pt-10 pb-10 flex flex-col items-center gap-3 text-muted-foreground">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p>Loading invitation...</p>
            </CardContent>
          </Card>
        )}

        {!loading && error && !success && (
          <Card className="border-destructive/30">
            <CardContent className="pt-10 pb-10 text-center space-y-4">
              <AlertCircle className="w-12 h-12 text-destructive mx-auto" />
              <h2 className="text-xl font-bold text-foreground">Invitation Invalid</h2>
              <p className="text-muted-foreground">{error}</p>
              <Button variant="outline" onClick={() => setLocation("/login")}>Go to Login</Button>
            </CardContent>
          </Card>
        )}

        {success && (
          <Card className="border-green-500/30">
            <CardContent className="pt-10 pb-10 text-center space-y-4">
              <CheckCircle2 className="w-14 h-14 text-green-500 mx-auto" />
              <h2 className="text-2xl font-bold text-foreground">Account Created!</h2>
              <p className="text-muted-foreground">Your account has been set up successfully. You can now log in with your email and password.</p>
              <Button onClick={() => setLocation("/login")} className="w-full">Go to Login</Button>
            </CardContent>
          </Card>
        )}

        {!loading && invite && !success && (
          <Card>
            <CardContent className="pt-8 pb-8 space-y-6">
              {/* Invitation details */}
              <div className="text-center space-y-2">
                <h1 className="text-2xl font-bold text-foreground">You're Invited!</h1>
                <p className="text-muted-foreground text-sm">
                  <span className="text-foreground font-medium">{invite.invitedBy}</span> has invited you to join MeterOps as
                </p>
                <Badge variant={invite.role === "admin" ? "default" : "secondary"} className="text-sm px-3 py-1 gap-1.5">
                  {invite.role === "admin" ? <Shield className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
                  <span className="capitalize">{invite.role}</span>
                </Badge>
              </div>

              {/* Privileges */}
              <div className="bg-muted/20 rounded-lg border border-border/50 p-4 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Your Permissions</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {Object.entries(invite.privileges).filter(([, v]) => v).map(([key]) => (
                    <div key={key} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CheckCircle2 className="w-3 h-3 text-green-500 shrink-0" />
                      {PRIVILEGE_LABELS[key] ?? key}
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                Joining as <span className="font-medium text-foreground">{invite.email}</span>
              </p>

              {error && (
                <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-destructive text-sm text-center">{error}</div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input id="name" type="text" value={name} onChange={e => setName(e.target.value)} className="pl-9" placeholder="Your full name" required />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} className="pl-9" placeholder="••••••••" required />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirm">Confirm Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input id="confirm" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} className="pl-9" placeholder="••••••••" required />
                  </div>
                </div>
                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Setting up...</> : "Create My Account"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
