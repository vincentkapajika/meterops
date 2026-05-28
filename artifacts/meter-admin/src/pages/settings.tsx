import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout/admin-layout";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import {
  Settings2, Zap, Smartphone, CreditCard, Monitor, Globe, Link2,
  Eye, EyeOff, Save, RefreshCw, CheckCircle2, AlertCircle, ChevronRight, Search, Check, ChevronDown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { COUNTRIES, CURRENCIES as CURRENCY_LIST, LANGUAGES as LANGUAGE_LIST } from "@/lib/locale-data";
import { AnimatePresence, motion } from "framer-motion";

type Section = "ami" | "payments" | "pos" | "app";

const SECTIONS: { id: Section; label: string; icon: any; description: string }[] = [
  { id: "ami", label: "AMI Integration", icon: Zap, description: "Stronpower API credentials" },
  { id: "payments", label: "Payment Methods", icon: Smartphone, description: "Mobile money & card processor" },
  { id: "pos", label: "POS Integration", icon: Monitor, description: "External POS software link" },
  { id: "app", label: "Application", icon: Globe, description: "Currency, language & display" },
];

// Searchable dropdown for country / currency
function SearchableSelect({
  value, onChange, options, placeholder = "Search…"
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; left?: string; sub?: string }[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const filtered = options.filter(o =>
    o.label.toLowerCase().includes(q.toLowerCase()) ||
    o.value.toLowerCase().includes(q.toLowerCase())
  );
  const selected = options.find(o => o.value === value);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => { setOpen(s => !s); setQ(""); }}
        className="mt-1 w-full h-10 px-3 flex items-center gap-2 rounded-md border border-input bg-background text-sm text-left hover:border-primary/50 transition-colors"
      >
        {selected?.left && <span className="text-base">{selected.left}</span>}
        <span className="flex-1 truncate">{selected?.label ?? value}</span>
        <ChevronDown className={cn("w-4 h-4 text-muted-foreground shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12 }}
              className="absolute z-50 mt-1 w-full bg-popover border border-border rounded-md shadow-xl overflow-hidden"
            >
              <div className="p-2 border-b border-border">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <input
                    autoFocus
                    value={q}
                    onChange={e => setQ(e.target.value)}
                    placeholder={placeholder}
                    className="w-full pl-7 pr-2 py-1.5 text-sm bg-muted rounded border-0 outline-none"
                  />
                </div>
              </div>
              <div className="max-h-52 overflow-y-auto py-1">
                {filtered.length === 0 && <div className="px-3 py-2 text-xs text-muted-foreground">No results</div>}
                {filtered.map(o => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => { onChange(o.value); setOpen(false); }}
                    className={cn(
                      "w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-accent transition-colors",
                      o.value === value && "bg-primary/10 text-primary"
                    )}
                  >
                    {o.left && <span className="text-base w-6 text-center shrink-0">{o.left}</span>}
                    <span className="flex-1 truncate">{o.label}</span>
                    {o.sub && <span className="text-xs text-muted-foreground shrink-0">{o.sub}</span>}
                    {o.value === value && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function PasswordField({ label, id, value, onChange, placeholder }: {
  label: string; id: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="relative mt-1">
        <Input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder ?? "••••••••"}
          className="pr-10"
        />
        <button
          type="button"
          onClick={() => setShow(s => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { apiConfig } = useAuth();
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState<Section>("ami");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [testingAmi, setTestingAmi] = useState(false);
  const [amiStatus, setAmiStatus] = useState<"idle" | "ok" | "error">("idle");

  const [settings, setSettings] = useState<Record<string, string>>({
    // AMI / Stronpower
    stron_api_url: "",
    stron_company: "",
    stron_username: "",
    stron_password: "",
    // Airtel Money
    airtel_api_key: "",
    airtel_api_secret: "",
    airtel_merchant_id: "",
    // Orange Money
    orange_api_key: "",
    orange_api_secret: "",
    orange_merchant_id: "",
    // Card Processor
    card_provider: "",
    card_api_key: "",
    card_api_secret: "",
    // POS Integration
    pos_enabled: "false",
    pos_software_url: "",
    pos_api_key: "",
    pos_printer_format: "80mm",
    // App Settings
    app_country: "CM",
    app_currency: "XAF",
    app_language: "fr",
    app_dark_mode: "true",
    app_default_payment: "cash",
    app_company_name: "MeterOps",
    app_support_email: "",
    app_support_phone: "",
  });

  const set = (key: string) => (value: string) =>
    setSettings(prev => ({ ...prev, [key]: value }));

  // Load settings from API
  useEffect(() => {
    const token = apiConfig.request.headers.Authorization ?? "";
    fetch(`/api/settings`, {
      headers: { Authorization: token },
    })
      .then(r => r.json())
      .then(data => {
        if (data && typeof data === "object") {
          setSettings(prev => ({ ...prev, ...data }));
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    const token = apiConfig.request.headers.Authorization ?? "";
    try {
      const res = await fetch(`/api/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: token },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error("Failed");
      toast({ title: "Settings saved", description: "Changes have been applied successfully." });
    } catch {
      toast({ title: "Save failed", description: "Could not save settings. Please try again.", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestAmi = async () => {
    setTestingAmi(true);
    setAmiStatus("idle");
    const token = apiConfig.request.headers.Authorization ?? "";
    // Save first, then test via a lookup
    try {
      await fetch(`/api/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: token },
        body: JSON.stringify({
          stron_api_url: settings.stron_api_url,
          stron_company: settings.stron_company,
          stron_username: settings.stron_username,
          stron_password: settings.stron_password,
        }),
      });
      // Try to hit any vending API meter lookup as a connectivity check
      const testRes = await fetch(`/api/meters/lookup/TEST-CONN`, {
        headers: { Authorization: token },
      });
      // A 404 means we reached the server (connectivity is OK), 502 means AMI is unreachable
      setAmiStatus(testRes.status === 502 ? "error" : "ok");
    } catch {
      setAmiStatus("error");
    } finally {
      setTestingAmi(false);
    }
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Settings2 className="w-6 h-6 text-primary" />
              Application Settings
            </h1>
            <p className="text-muted-foreground mt-1">Configure integrations, payment providers, and app preferences</p>
          </div>
          <Button onClick={handleSave} disabled={isSaving} className="gap-2">
            {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isSaving ? "Saving…" : "Save All Changes"}
          </Button>
        </div>

        <div className="grid grid-cols-4 gap-6">
          {/* Sidebar nav */}
          <div className="col-span-1 space-y-1">
            {SECTIONS.map(s => (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all text-left",
                  activeSection === s.id
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <s.icon className="w-4 h-4 shrink-0" />
                <span>{s.label}</span>
                {activeSection === s.id && <ChevronRight className="w-4 h-4 ml-auto" />}
              </button>
            ))}
          </div>

          {/* Main content */}
          <div className="col-span-3 space-y-4">

            {/* ── AMI Integration ── */}
            {activeSection === "ami" && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Zap className="w-5 h-5 text-yellow-500" />
                        Stronpower AMI Integration
                      </CardTitle>
                      <CardDescription className="mt-1">
                        Credentials for the Stronpower AMI vending API. These are used to generate recharge tokens.
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {amiStatus === "ok" && <Badge variant="success" className="gap-1"><CheckCircle2 className="w-3 h-3" />Connected</Badge>}
                      {amiStatus === "error" && <Badge variant="destructive" className="gap-1"><AlertCircle className="w-3 h-3" />Failed</Badge>}
                      <Button variant="outline" size="sm" onClick={handleTestAmi} disabled={testingAmi} className="gap-2">
                        {testingAmi ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3" />}
                        Test Connection
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="stron_api_url">API Base URL</Label>
                    <Input
                      id="stron_api_url"
                      value={settings.stron_api_url}
                      onChange={e => set("stron_api_url")(e.target.value)}
                      placeholder="http://www.server-newa.stronpower.com/api"
                      className="mt-1 font-mono text-sm"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Leave blank to use the default Stronpower server</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="stron_company">Company Name</Label>
                      <Input
                        id="stron_company"
                        value={settings.stron_company}
                        onChange={e => set("stron_company")(e.target.value)}
                        placeholder="MasterDev"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="stron_username">Username</Label>
                      <Input
                        id="stron_username"
                        value={settings.stron_username}
                        onChange={e => set("stron_username")(e.target.value)}
                        placeholder="admin@example.com"
                        className="mt-1"
                      />
                    </div>
                  </div>
                  <PasswordField
                    label="Password"
                    id="stron_password"
                    value={settings.stron_password}
                    onChange={set("stron_password")}
                  />
                  <div className="p-3 bg-muted/50 rounded-lg border border-border text-xs text-muted-foreground">
                    <strong>Note:</strong> The password is stored encrypted in the database. Masked values (••••••••) will not overwrite the saved password.
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ── Payment Methods ── */}
            {activeSection === "payments" && (
              <div className="space-y-4">
                {/* Airtel Money */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Smartphone className="w-4 h-4 text-red-500" />
                      Airtel Money
                    </CardTitle>
                    <CardDescription>API credentials for Airtel Money mobile payments</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Merchant ID</Label>
                        <Input className="mt-1" value={settings.airtel_merchant_id} onChange={e => set("airtel_merchant_id")(e.target.value)} placeholder="MERCHANT-001" />
                      </div>
                      <div>
                        <Label>API Key</Label>
                        <Input className="mt-1" value={settings.airtel_api_key} onChange={e => set("airtel_api_key")(e.target.value)} placeholder="Public API key" />
                      </div>
                    </div>
                    <PasswordField label="API Secret" id="airtel_api_secret" value={settings.airtel_api_secret} onChange={set("airtel_api_secret")} />
                  </CardContent>
                </Card>

                {/* Orange Money */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Smartphone className="w-4 h-4 text-orange-500" />
                      Orange Money
                    </CardTitle>
                    <CardDescription>API credentials for Orange Money mobile payments</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Merchant ID</Label>
                        <Input className="mt-1" value={settings.orange_merchant_id} onChange={e => set("orange_merchant_id")(e.target.value)} placeholder="MERCHANT-001" />
                      </div>
                      <div>
                        <Label>API Key</Label>
                        <Input className="mt-1" value={settings.orange_api_key} onChange={e => set("orange_api_key")(e.target.value)} placeholder="Public API key" />
                      </div>
                    </div>
                    <PasswordField label="API Secret" id="orange_api_secret" value={settings.orange_api_secret} onChange={set("orange_api_secret")} />
                  </CardContent>
                </Card>

                {/* Card Processor */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CreditCard className="w-4 h-4 text-blue-500" />
                      Card Processor
                    </CardTitle>
                    <CardDescription>Stripe, PayStack, CinetPay, or any card payment provider</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label>Provider</Label>
                      <select
                        className="mt-1 w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                        value={settings.card_provider}
                        onChange={e => set("card_provider")(e.target.value)}
                      >
                        <option value="">Select provider…</option>
                        <option value="stripe">Stripe</option>
                        <option value="paystack">PayStack</option>
                        <option value="cinetpay">CinetPay</option>
                        <option value="campay">CamPay</option>
                        <option value="flutterwave">Flutterwave</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Public API Key</Label>
                        <Input className="mt-1" value={settings.card_api_key} onChange={e => set("card_api_key")(e.target.value)} placeholder="pk_live_..." />
                      </div>
                      <PasswordField label="Secret API Key" id="card_api_secret" value={settings.card_api_secret} onChange={set("card_api_secret")} placeholder="sk_live_..." />
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ── POS Integration ── */}
            {activeSection === "pos" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Monitor className="w-5 h-5 text-purple-500" />
                    External POS Integration
                  </CardTitle>
                  <CardDescription>Link to an external point-of-sale system for automated receipt printing</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Enable toggle */}
                  <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border border-border">
                    <div>
                      <div className="font-medium text-sm text-foreground">Enable POS Integration</div>
                      <div className="text-xs text-muted-foreground mt-0.5">Send receipts and token data to your POS system</div>
                    </div>
                    <button
                      onClick={() => set("pos_enabled")(settings.pos_enabled === "true" ? "false" : "true")}
                      className={cn(
                        "relative w-12 h-6 rounded-full transition-colors focus:outline-none",
                        settings.pos_enabled === "true" ? "bg-primary" : "bg-muted-foreground/30"
                      )}
                    >
                      <div className={cn(
                        "absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform",
                        settings.pos_enabled === "true" ? "translate-x-7" : "translate-x-1"
                      )} />
                    </button>
                  </div>

                  <div className={cn("space-y-4", settings.pos_enabled !== "true" && "opacity-50 pointer-events-none")}>
                    <div>
                      <Label>POS Software URL</Label>
                      <div className="flex gap-2 mt-1">
                        <div className="relative flex-1">
                          <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            className="pl-9 font-mono text-sm"
                            value={settings.pos_software_url}
                            onChange={e => set("pos_software_url")(e.target.value)}
                            placeholder="http://localhost:8090/api"
                          />
                        </div>
                        <Button
                          variant="outline"
                          onClick={() => window.open(settings.pos_software_url || "#", "_blank")}
                          disabled={!settings.pos_software_url}
                        >
                          Test
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">The HTTP endpoint where receipts and tokens will be POSTed</p>
                    </div>
                    <PasswordField
                      label="POS API Key (if required)"
                      id="pos_api_key"
                      value={settings.pos_api_key}
                      onChange={set("pos_api_key")}
                      placeholder="Optional authentication key"
                    />
                    <div>
                      <Label>Printer Format</Label>
                      <div className="flex gap-3 mt-2">
                        {["58mm", "80mm", "A4"].map(fmt => (
                          <button
                            key={fmt}
                            onClick={() => set("pos_printer_format")(fmt)}
                            className={cn(
                              "px-4 py-2 rounded-lg border text-sm font-medium transition-all",
                              settings.pos_printer_format === fmt
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border bg-background text-muted-foreground hover:border-primary/50"
                            )}
                          >
                            {fmt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ── Application Settings ── */}
            {activeSection === "app" && (
              <div className="space-y-4">
                {/* Display */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Globe className="w-4 h-4 text-green-500" />
                      Display & Localization
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label>Country / Region</Label>
                      <SearchableSelect
                        value={settings.app_country}
                        onChange={set("app_country")}
                        options={COUNTRIES.filter(c => c.code !== "NG2").map(c => ({
                          value: c.code,
                          label: c.name,
                          left: c.flag,
                          sub: c.dialCode,
                        }))}
                        placeholder="Search country…"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Currency</Label>
                        <SearchableSelect
                          value={settings.app_currency}
                          onChange={set("app_currency")}
                          options={CURRENCY_LIST.map(c => ({
                            value: c.code,
                            label: `${c.code} — ${c.name}`,
                            left: c.symbol,
                            sub: c.symbol,
                          }))}
                          placeholder="Search currency…"
                        />
                      </div>
                      <div>
                        <Label>Language</Label>
                        <SearchableSelect
                          value={settings.app_language}
                          onChange={set("app_language")}
                          options={LANGUAGE_LIST.map(l => ({
                            value: l.code,
                            label: l.label,
                            left: l.flag,
                          }))}
                          placeholder="Search language…"
                        />
                      </div>
                    </div>
                    <div>
                      <Label>Default Payment Method</Label>
                      <select
                        className="mt-1 w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                        value={settings.app_default_payment}
                        onChange={e => set("app_default_payment")(e.target.value)}
                      >
                        <option value="cash">Cash</option>
                        <option value="airtel_money">Airtel Money</option>
                        <option value="orange_money">Orange Money</option>
                        <option value="card">Card</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border border-border">
                      <div>
                        <div className="font-medium text-sm text-foreground">Dark Mode</div>
                        <div className="text-xs text-muted-foreground mt-0.5">Use dark theme across the admin dashboard</div>
                      </div>
                      <button
                        onClick={() => set("app_dark_mode")(settings.app_dark_mode === "true" ? "false" : "true")}
                        className={cn(
                          "relative w-12 h-6 rounded-full transition-colors focus:outline-none",
                          settings.app_dark_mode === "true" ? "bg-primary" : "bg-muted-foreground/30"
                        )}
                      >
                        <div className={cn(
                          "absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform",
                          settings.app_dark_mode === "true" ? "translate-x-7" : "translate-x-1"
                        )} />
                      </button>
                    </div>
                  </CardContent>
                </Card>

                {/* Company Info */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Company / Support Info</CardTitle>
                    <CardDescription>Shown on receipts and in the customer app footer</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label>Company Name</Label>
                      <Input className="mt-1" value={settings.app_company_name} onChange={e => set("app_company_name")(e.target.value)} placeholder="MeterOps" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Support Email</Label>
                        <Input type="email" className="mt-1" value={settings.app_support_email} onChange={e => set("app_support_email")(e.target.value)} placeholder="support@example.com" />
                      </div>
                      <div>
                        <Label>Support Phone</Label>
                        <Input className="mt-1" value={settings.app_support_phone} onChange={e => set("app_support_phone")(e.target.value)} placeholder="+237 000 000 000" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Save button (bottom) */}
            <div className="flex justify-end pt-2">
              <Button onClick={handleSave} disabled={isSaving} className="gap-2">
                {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isSaving ? "Saving…" : "Save Changes"}
              </Button>
            </div>

          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
