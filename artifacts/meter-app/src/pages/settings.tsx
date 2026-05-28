import { useState, useCallback } from "react";
import { useAuth } from "@/lib/auth";
import { COUNTRIES, CURRENCIES, LANGUAGES, getCountry, getCurrency } from "@/lib/locale-data";
import { Bell, Globe, Moon, Sun, ChevronDown, Search, Check, User, Shield, Palette, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const PREF_KEY = "meter_app_prefs";

interface Prefs {
  country: string;
  currency: string;
  language: string;
  theme: "dark" | "light";
  notif_low_balance: boolean;
  notif_recharge: boolean;
  notif_alerts: boolean;
}

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (raw) return { ...defaultPrefs(), ...JSON.parse(raw) };
  } catch {}
  return defaultPrefs();
}

function defaultPrefs(): Prefs {
  return {
    country: "CM",
    currency: "XAF",
    language: "fr",
    theme: "dark",
    notif_low_balance: true,
    notif_recharge: true,
    notif_alerts: true,
  };
}

function savePrefs(prefs: Prefs) {
  localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
}

// Dropdown that searches countries or currencies
function SearchableDropdown({
  value,
  onChange,
  options,
  renderOption,
  renderSelected,
  placeholder = "Search…",
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; sub?: string; left?: string }[];
  renderOption?: (o: { value: string; label: string; sub?: string; left?: string }) => React.ReactNode;
  renderSelected?: (value: string) => React.ReactNode;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = options.filter(o =>
    o.label.toLowerCase().includes(query.toLowerCase()) ||
    o.value.toLowerCase().includes(query.toLowerCase()) ||
    (o.sub ?? "").toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => { setOpen(o => !o); setQuery(""); }}
        className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:border-primary/40 text-sm text-left transition-all"
      >
        <span className="flex-1">{renderSelected ? renderSelected(value) : value}</span>
        <ChevronDown className={cn("w-4 h-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="absolute z-50 mt-1 w-full bg-[#0f1a2e] border border-white/10 rounded-xl shadow-2xl overflow-hidden"
            >
              <div className="p-2 border-b border-white/10">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <input
                    autoFocus
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder={placeholder}
                    className="w-full pl-8 pr-3 py-1.5 text-sm bg-white/5 border border-white/10 rounded-lg outline-none placeholder:text-muted-foreground text-foreground"
                  />
                </div>
              </div>
              <div className="max-h-56 overflow-y-auto py-1">
                {filtered.length === 0 && (
                  <div className="px-3 py-2 text-xs text-muted-foreground">No results</div>
                )}
                {filtered.map(o => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => { onChange(o.value); setOpen(false); }}
                    className={cn(
                      "w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left hover:bg-white/5 transition-colors",
                      o.value === value && "bg-primary/10 text-primary"
                    )}
                  >
                    {o.left && <span className="text-base w-6 text-center shrink-0">{o.left}</span>}
                    <span className="flex-1">{renderOption ? renderOption(o) : o.label}</span>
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

function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-sm font-medium text-foreground">{label}</div>
        {description && <div className="text-xs text-muted-foreground mt-0.5">{description}</div>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={cn(
          "relative shrink-0 w-11 h-6 rounded-full transition-colors focus:outline-none",
          checked ? "bg-primary" : "bg-white/15"
        )}
      >
        <div className={cn(
          "absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform",
          checked ? "translate-x-6" : "translate-x-1"
        )} />
      </button>
    </div>
  );
}

type Tab = "preferences" | "notifications" | "account";

export default function SettingsPage() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("preferences");

  const update = useCallback(<K extends keyof Prefs>(key: K, value: Prefs[K]) => {
    setPrefs(prev => ({ ...prev, [key]: value }));
    setSaved(false);
  }, []);

  const handleSave = () => {
    savePrefs(prefs);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const countryOptions = COUNTRIES.filter(c => c.code !== "NG2").map(c => ({
    value: c.code,
    label: c.name,
    sub: c.dialCode,
    left: c.flag,
  }));

  const currencyOptions = CURRENCIES.map(c => ({
    value: c.code,
    label: `${c.code} — ${c.name}`,
    sub: c.symbol,
    left: c.symbol,
  }));

  const languageOptions = LANGUAGES.map(l => ({
    value: l.code,
    label: l.label,
    left: l.flag,
  }));

  const selectedCountry = getCountry(prefs.country);
  const selectedCurrency = getCurrency(prefs.currency);
  const selectedLanguage = LANGUAGES.find(l => l.code === prefs.language);

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: "preferences", label: "Preferences", icon: Globe },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "account", label: "Account", icon: User },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      <div className="space-y-1">
        <h1 className="text-3xl font-display font-bold text-white tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your preferences and account</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 p-1 bg-white/5 border border-white/10 rounded-2xl">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium transition-all",
              activeTab === t.id
                ? "bg-primary/20 text-primary border border-primary/20"
                : "text-muted-foreground hover:text-white"
            )}
          >
            <t.icon className="w-4 h-4" />
            <span className="hidden sm:block">{t.label}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
          className="space-y-4"
        >

          {/* ── Preferences ── */}
          {activeTab === "preferences" && (
            <>
              {/* Country & Region */}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-5">
                <div className="flex items-center gap-2 mb-2">
                  <Globe className="w-4 h-4 text-primary" />
                  <span className="font-semibold text-white text-sm">Country & Region</span>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Country</label>
                  <SearchableDropdown
                    value={prefs.country}
                    onChange={v => update("country", v)}
                    options={countryOptions}
                    placeholder="Search country…"
                    renderSelected={v => {
                      const c = getCountry(v);
                      return c ? (
                        <span className="flex items-center gap-2">
                          <span className="text-base">{c.flag}</span>
                          <span className="text-foreground">{c.name}</span>
                          <span className="text-muted-foreground text-xs ml-auto">{c.dialCode}</span>
                        </span>
                      ) : v;
                    }}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Currency</label>
                  <SearchableDropdown
                    value={prefs.currency}
                    onChange={v => update("currency", v)}
                    options={currencyOptions}
                    placeholder="Search currency…"
                    renderSelected={v => {
                      const c = getCurrency(v);
                      return c ? (
                        <span className="flex items-center gap-2">
                          <span className="font-mono text-primary text-sm">{c.symbol}</span>
                          <span className="text-foreground">{c.code}</span>
                          <span className="text-muted-foreground text-xs">— {c.name}</span>
                        </span>
                      ) : v;
                    }}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Language</label>
                  <SearchableDropdown
                    value={prefs.language}
                    onChange={v => update("language", v)}
                    options={languageOptions}
                    placeholder="Search language…"
                    renderSelected={v => {
                      const l = LANGUAGES.find(x => x.code === v);
                      return l ? (
                        <span className="flex items-center gap-2">
                          <span className="text-base">{l.flag}</span>
                          <span className="text-foreground">{l.label}</span>
                        </span>
                      ) : v;
                    }}
                  />
                </div>
              </div>

              {/* Theme */}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Palette className="w-4 h-4 text-primary" />
                  <span className="font-semibold text-white text-sm">Appearance</span>
                </div>
                <label className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Theme</label>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  {(["dark", "light"] as const).map(t => (
                    <button
                      key={t}
                      onClick={() => update("theme", t)}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-medium transition-all",
                        prefs.theme === t
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-white/10 bg-white/5 text-muted-foreground hover:border-white/20"
                      )}
                    >
                      {t === "dark" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                      {t === "dark" ? "Dark" : "Light"}
                      {prefs.theme === t && <Check className="w-4 h-4 ml-auto" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Current selection summary */}
              <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-1.5">
                  <span className="text-muted-foreground">Country:</span>
                  <span className="text-white font-medium">{selectedCountry?.flag} {selectedCountry?.name ?? prefs.country}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-muted-foreground">Currency:</span>
                  <span className="text-white font-medium">{selectedCurrency?.symbol} {selectedCurrency?.code ?? prefs.currency}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-muted-foreground">Language:</span>
                  <span className="text-white font-medium">{selectedLanguage?.flag} {selectedLanguage?.label ?? prefs.language}</span>
                </div>
              </div>
            </>
          )}

          {/* ── Notifications ── */}
          {activeTab === "notifications" && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2 mb-2">
                <Bell className="w-4 h-4 text-primary" />
                <span className="font-semibold text-white text-sm">Notification Preferences</span>
              </div>
              <div className="space-y-4 divide-y divide-white/5">
                <Toggle
                  checked={prefs.notif_low_balance}
                  onChange={v => update("notif_low_balance", v)}
                  label="Low Balance Alerts"
                  description="Get notified when your meter balance falls below the threshold"
                />
                <div className="pt-4">
                  <Toggle
                    checked={prefs.notif_recharge}
                    onChange={v => update("notif_recharge", v)}
                    label="Recharge Confirmations"
                    description="Receive a notification after each successful recharge"
                  />
                </div>
                <div className="pt-4">
                  <Toggle
                    checked={prefs.notif_alerts}
                    onChange={v => update("notif_alerts", v)}
                    label="Meter Status Alerts"
                    description="Be notified of meter errors, disconnections, and status changes"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── Account ── */}
          {activeTab === "account" && (
            <div className="space-y-4">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <User className="w-4 h-4 text-primary" />
                  <span className="font-semibold text-white text-sm">Account Information</span>
                </div>
                <div className="flex items-center gap-4 p-4 bg-white/5 rounded-xl border border-white/10">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/30 to-blue-600/30 border border-primary/30 flex items-center justify-center text-2xl font-bold text-primary">
                    {user?.name?.charAt(0)?.toUpperCase() ?? "?"}
                  </div>
                  <div>
                    <div className="font-semibold text-white text-base">{user?.name ?? "—"}</div>
                    <div className="text-muted-foreground text-sm">{user?.email ?? "—"}</div>
                    {user?.phone && <div className="text-muted-foreground text-xs mt-0.5">{user.phone}</div>}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  To update your name, email, or phone number go to your <a href="/profile" className="text-primary hover:underline">Profile page</a>.
                </p>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="w-4 h-4 text-primary" />
                  <span className="font-semibold text-white text-sm">Security</span>
                </div>
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10">
                  <div>
                    <div className="text-sm font-medium text-foreground">Password</div>
                    <div className="text-xs text-muted-foreground mt-0.5">Last changed: unknown</div>
                  </div>
                  <a href="/profile" className="text-xs text-primary hover:underline">Change →</a>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Save button */}
      {activeTab !== "account" && (
        <div className="flex items-center justify-end gap-3 pt-2">
          <AnimatePresence>
            {saved && (
              <motion.span
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-1.5 text-sm text-green-400"
              >
                <Check className="w-4 h-4" />
                Saved!
              </motion.span>
            )}
          </AnimatePresence>
          <button
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors"
          >
            Save Preferences
          </button>
        </div>
      )}
    </div>
  );
}
