import { useState } from "react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { useGetUsers } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { UserPlus, Mail, Copy, Check, Trash2, Clock, CheckCircle2, Users, Send, Shield, ShoppingBag } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

type InviteRole = "admin" | "vendor";

const DEFAULT_PRIVILEGES = {
  canViewMeters: true,
  canManageMeters: false,
  canViewRecharges: true,
  canManageRecharges: false,
  canViewUsers: false,
  canManageUsers: false,
  canViewAlerts: true,
  canManageAlerts: false,
};

const PRIVILEGE_LABELS: Record<string, string> = {
  canViewMeters: "View Meters",
  canManageMeters: "Manage Meters",
  canViewRecharges: "View Recharges",
  canManageRecharges: "Process Recharges",
  canViewUsers: "View Users",
  canManageUsers: "Manage Users",
  canViewAlerts: "View Alerts",
  canManageAlerts: "Manage Alerts",
};

export default function UsersPage() {
  const { apiConfig } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"users" | "invitations">("users");
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Invite form state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<InviteRole>("vendor");
  const [privileges, setPrivileges] = useState({ ...DEFAULT_PRIVILEGES });

  // Queries
  const { data: users, isLoading: loadingUsers } = useGetUsers(apiConfig);

  const { data: invitations, isLoading: loadingInvitations } = useQuery({
    queryKey: ["invitations"],
    queryFn: async () => {
      const res = await fetch("/api/invitations", { headers: apiConfig.request.headers });
      if (!res.ok) throw new Error("Failed to load invitations");
      return res.json() as Promise<any[]>;
    },
    refetchInterval: 30_000,
  });

  // Mutations
  const createInvitation = useMutation({
    mutationFn: async (body: object) => {
      const res = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...apiConfig.request.headers },
        body: JSON.stringify(body),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitations"] });
      setShowInviteForm(false);
      setInviteEmail("");
      setPrivileges({ ...DEFAULT_PRIVILEGES });
      toast({ title: "Invitation created", description: "Share the link with the invitee." });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const revokeInvitation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/invitations/${id}`, {
        method: "DELETE",
        headers: apiConfig.request.headers,
      });
      if (!res.ok) throw new Error("Failed to revoke");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitations"] });
      toast({ title: "Invitation revoked" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault();
    createInvitation.mutate({ email: inviteEmail, role: inviteRole, privileges });
  }

  function copyInviteLink(token: string) {
    const base = window.location.origin;
    const link = `${base}/admin/accept-invite?token=${token}`;
    navigator.clipboard.writeText(link);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
    toast({ title: "Link copied!", description: "Share this link with the invitee." });
  }

  function handleRoleChange(role: InviteRole) {
    setInviteRole(role);
    if (role === "admin") {
      setPrivileges({
        canViewMeters: true, canManageMeters: true,
        canViewRecharges: true, canManageRecharges: true,
        canViewUsers: true, canManageUsers: true,
        canViewAlerts: true, canManageAlerts: true,
      });
    } else {
      setPrivileges({ ...DEFAULT_PRIVILEGES });
    }
  }

  const statusColors: Record<string, string> = {
    pending: "warning",
    accepted: "success",
    expired: "destructive",
  };

  return (
    <AdminLayout>
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Team Management</h1>
          <p className="text-muted-foreground mt-1">Manage users, admins, and vendors.</p>
        </div>
        <Button onClick={() => { setActiveTab("invitations"); setShowInviteForm(true); }} className="gap-2 shrink-0">
          <UserPlus className="w-4 h-4" /> Invite Member
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 p-1 bg-muted/30 rounded-lg border border-border/50 w-fit">
        {(["users", "invitations"] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 rounded-md text-sm font-medium transition-all capitalize flex items-center gap-2 ${
              activeTab === tab ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab === "users" ? <Users className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
            {tab}
            {tab === "invitations" && invitations && (
              <span className="ml-1 bg-primary/20 text-primary text-xs px-1.5 py-0.5 rounded-full">
                {invitations.filter(i => i.status === "pending").length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Users Tab */}
      {activeTab === "users" && (
        <Card className="overflow-hidden border-border/50">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/30 text-muted-foreground uppercase text-xs">
                <tr>
                  <th className="px-6 py-4 font-medium">Name</th>
                  <th className="px-6 py-4 font-medium">Email</th>
                  <th className="px-6 py-4 font-medium">Phone</th>
                  <th className="px-6 py-4 font-medium">Role</th>
                  <th className="px-6 py-4 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {loadingUsers ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">Loading users...</td></tr>
                ) : users?.length === 0 ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">No users found.</td></tr>
                ) : (
                  users?.map((user) => (
                    <tr key={user.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-6 py-4 font-medium text-foreground flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                          {user.name?.charAt(0)?.toUpperCase()}
                        </div>
                        {user.name}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">{user.email}</td>
                      <td className="px-6 py-4 text-muted-foreground">{user.phone || '-'}</td>
                      <td className="px-6 py-4">
                        <Badge variant={user.role === 'admin' ? 'default' : user.role === 'vendor' ? 'secondary' : 'outline'} className="capitalize gap-1">
                          {user.role === 'admin' && <Shield className="w-3 h-3" />}
                          {user.role === 'vendor' && <ShoppingBag className="w-3 h-3" />}
                          {user.role}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">{format(new Date(user.createdAt), "MMM d, yyyy")}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Invitations Tab */}
      {activeTab === "invitations" && (
        <div className="space-y-6">
          {/* Invite Form */}
          {showInviteForm ? (
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Send className="w-4 h-4 text-primary" /> Create Invitation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleInviteSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="inviteEmail">Email Address</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="inviteEmail"
                          type="email"
                          value={inviteEmail}
                          onChange={e => setInviteEmail(e.target.value)}
                          className="pl-9"
                          placeholder="colleague@company.com"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Role</Label>
                      <div className="flex gap-2">
                        {(["vendor", "admin"] as const).map(role => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => handleRoleChange(role)}
                            className={`flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                              inviteRole === role
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border text-muted-foreground hover:border-primary/50"
                            }`}
                          >
                            {role === "admin" ? <Shield className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                            <span className="capitalize">{role}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Privileges */}
                  <div className="space-y-3">
                    <Label>Privileges</Label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 p-4 bg-muted/20 rounded-lg border border-border/50">
                      {Object.entries(privileges).map(([key, value]) => (
                        <label key={key} className="flex items-center gap-2 cursor-pointer group">
                          <input
                            type="checkbox"
                            checked={value}
                            onChange={e => setPrivileges(p => ({ ...p, [key]: e.target.checked }))}
                            className="w-4 h-4 accent-primary rounded"
                          />
                          <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">
                            {PRIVILEGE_LABELS[key]}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button type="submit" disabled={createInvitation.isPending} className="gap-2">
                      <Send className="w-4 h-4" />
                      {createInvitation.isPending ? "Creating..." : "Create Invitation"}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setShowInviteForm(false)}>Cancel</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : (
            <Button onClick={() => setShowInviteForm(true)} variant="outline" className="gap-2">
              <UserPlus className="w-4 h-4" /> New Invitation
            </Button>
          )}

          {/* Invitations List */}
          <Card className="overflow-hidden border-border/50">
            <CardHeader>
              <CardTitle className="text-base">Pending & Recent Invitations</CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/30 text-muted-foreground uppercase text-xs">
                  <tr>
                    <th className="px-6 py-3 font-medium">Email</th>
                    <th className="px-6 py-3 font-medium">Role</th>
                    <th className="px-6 py-3 font-medium">Invited By</th>
                    <th className="px-6 py-3 font-medium">Expires</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {loadingInvitations ? (
                    <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">Loading invitations...</td></tr>
                  ) : !invitations?.length ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center">
                        <Mail className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                        <p className="text-muted-foreground">No invitations yet. Create one to get started.</p>
                      </td>
                    </tr>
                  ) : (
                    invitations.map(inv => (
                      <tr key={inv.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-6 py-4 font-medium text-foreground">{inv.email}</td>
                        <td className="px-6 py-4">
                          <Badge variant={inv.role === "admin" ? "default" : "secondary"} className="capitalize gap-1">
                            {inv.role === "admin" ? <Shield className="w-3 h-3" /> : <ShoppingBag className="w-3 h-3" />}
                            {inv.role}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-muted-foreground">{inv.invitedBy?.name ?? "—"}</td>
                        <td className="px-6 py-4 text-muted-foreground text-xs flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {format(new Date(inv.expiresAt), "MMM d, yyyy")}
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={(statusColors[inv.status] as any) || "outline"} className="capitalize gap-1">
                            {inv.status === "accepted" && <CheckCircle2 className="w-3 h-3" />}
                            {inv.status}
                          </Badge>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {inv.status === "pending" && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => copyInviteLink(inv.token)}
                                  className="gap-1 h-7 text-xs"
                                >
                                  {copiedToken === inv.token
                                    ? <><Check className="w-3 h-3 text-green-500" /> Copied</>
                                    : <><Copy className="w-3 h-3" /> Copy Link</>
                                  }
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => revokeInvitation.mutate(inv.id)}
                                  className="gap-1 h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                                >
                                  <Trash2 className="w-3 h-3" /> Revoke
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </AdminLayout>
  );
}
