import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { useLookupMeterByNumber, useCreateRecharge, getGetRechargesQueryKey, getGetMetersQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label, Badge } from "@/components/ui-components";
import { Search, CreditCard, Smartphone, Banknote, CheckCircle2, ArrowRight, Loader2, Copy, Printer, AlertCircle, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatCurrency, formatCubicMeters } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";

const TOAST_DURATION = 20; // seconds

function FailureToast({ message, onClose }: { message: string; onClose: () => void }) {
  const [remaining, setRemaining] = useState(TOAST_DURATION);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setRemaining(r => {
        if (r <= 1) {
          clearInterval(intervalRef.current!);
          onClose();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [onClose]);

  const progress = (remaining / TOAST_DURATION) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: -60, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -40, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-md mx-auto px-4"
    >
      <div className="bg-[#1a0a0a] border border-destructive/50 rounded-2xl shadow-2xl shadow-destructive/20 overflow-hidden">
        {/* Progress bar */}
        <div className="h-1 bg-destructive/20 w-full">
          <motion.div
            className="h-full bg-destructive"
            initial={{ width: "100%" }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 1, ease: "linear" }}
          />
        </div>

        <div className="p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-full bg-destructive/20 flex items-center justify-center flex-shrink-0 mt-0.5">
            <AlertCircle className="w-5 h-5 text-destructive" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-white text-sm mb-0.5">Token Generation Failed</div>
            <div className="text-destructive/90 text-xs leading-relaxed">{message}</div>
            <div className="text-muted-foreground text-xs mt-2">
              Closing in {remaining}s — no charge was applied
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-white transition-colors flex-shrink-0 p-1 rounded-lg hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function generateReceiptHTML(params: {
  rechargeId: number;
  meterNumber: string;
  location: string;
  ownerName: string | null;
  amount: number;
  units: number;
  token: string;
  paymentMethod: string;
  createdAt: string;
}): string {
  const { rechargeId, meterNumber, location, ownerName, amount, units, token, paymentMethod, createdAt } = params;

  const date = new Date(createdAt);
  const dateStr = date.toLocaleDateString("fr-CM", { day: "2-digit", month: "2-digit", year: "numeric" });
  const timeStr = date.toLocaleTimeString("fr-CM", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  const formattedToken = token.replace(/(.{4})/g, "$1 ").trim();
  const methodLabel: Record<string, string> = {
    cash: "ESPÈCES / CASH",
    airtel_money: "AIRTEL MONEY",
    orange_money: "ORANGE MONEY",
    card: "CARTE BANCAIRE",
  };

  const sep = "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━";
  const thinSep = "─────────────────────────────────────────";

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Reçu de Recharge — ${meterNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Courier New', Courier, monospace;
      font-size: 13px;
      width: 80mm;
      max-width: 80mm;
      margin: 0 auto;
      padding: 4mm 3mm 8mm;
      background: #fff;
      color: #000;
      line-height: 1.4;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .sep { white-space: pre; font-size: 11px; margin: 4px 0; overflow: hidden; }
    .thin { color: #555; }
    .row { display: flex; justify-content: space-between; margin: 2px 0; }
    .label { color: #444; }
    .value { font-weight: 600; text-align: right; max-width: 55%; word-break: break-all; }
    .token-box {
      border: 2px solid #000;
      padding: 8px 6px;
      margin: 8px 0;
      text-align: center;
    }
    .token-label {
      font-size: 10px;
      letter-spacing: 2px;
      text-transform: uppercase;
      margin-bottom: 6px;
      color: #555;
    }
    .token-number {
      font-size: 20px;
      font-weight: 900;
      letter-spacing: 3px;
      word-break: break-all;
      line-height: 1.6;
    }
    .instructions {
      font-size: 11px;
      color: #333;
      margin: 6px 0;
      text-align: center;
    }
    .logo {
      font-size: 18px;
      font-weight: 900;
      letter-spacing: 2px;
      margin-bottom: 2px;
    }
    .tagline {
      font-size: 10px;
      letter-spacing: 1px;
      color: #555;
      margin-bottom: 6px;
    }
    .ref { font-size: 11px; color: #444; }
    .amount-row {
      display: flex;
      justify-content: space-between;
      font-size: 14px;
      font-weight: 700;
      margin: 4px 0;
    }
    .units-row {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      margin: 2px 0;
    }
    .footer {
      font-size: 10px;
      color: #555;
      text-align: center;
      margin-top: 8px;
    }
    @media print {
      body { width: 80mm; }
      @page { margin: 0; size: 80mm auto; }
    }
  </style>
</head>
<body>
  <div class="center">
    <div class="logo">⚡ METEROPS</div>
    <div class="tagline">GESTION D'EAU / WATER MANAGEMENT</div>
  </div>

  <div class="sep">${sep}</div>

  <div class="center bold" style="font-size:14px;letter-spacing:1px;margin-bottom:4px;">REÇU DE RECHARGE</div>
  <div class="center ref">Réf: #${String(rechargeId).padStart(8, "0")}</div>

  <div class="sep thin">${thinSep}</div>

  <div class="row"><span class="label">Date:</span><span class="value">${dateStr}</span></div>
  <div class="row"><span class="label">Heure:</span><span class="value">${timeStr}</span></div>
  <div class="row"><span class="label">Compteur:</span><span class="value">${meterNumber}</span></div>
  <div class="row"><span class="label">Site:</span><span class="value">${location}</span></div>
  ${ownerName ? `<div class="row"><span class="label">Client:</span><span class="value">${ownerName}</span></div>` : ""}
  <div class="row"><span class="label">Paiement:</span><span class="value">${methodLabel[paymentMethod] ?? paymentMethod.toUpperCase()}</span></div>

  <div class="sep thin">${thinSep}</div>

  <div class="amount-row"><span>MONTANT PAYÉ:</span><span>${amount.toLocaleString("fr-CM", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} XAF</span></div>
  <div class="units-row"><span class="label">Crédit accordé:</span><span class="bold">${units.toFixed(3)} m³</span></div>

  <div class="sep">${sep}</div>

  <div class="token-box">
    <div class="token-label">🔑 CODE DE RECHARGE / VENDING TOKEN</div>
    <div class="token-number">${formattedToken}</div>
  </div>

  <div class="instructions">
    ▶ Entrez ce code sur votre compteur<br/>
    ▶ Enter this code on your meter keypad<br/>
    ▶ Appuyez sur <strong>#</strong> pour confirmer
  </div>

  <div class="sep thin">${thinSep}</div>

  <div class="center" style="font-size:11px;margin-top:4px;">
    ✓ Transaction vérifiée / Verified transaction<br/>
    Conservez ce reçu / Keep this receipt
  </div>

  <div class="footer">
    MeterOps — Powered by Stronpower AMI<br/>
    support@meterops.com | +237 000 000 000
  </div>
</body>
</html>`;
}

export default function Recharge() {
  const { authOptions, user } = useAuth();
  const queryClient = useQueryClient();

  const params = new URLSearchParams(window.location.search);
  const initialMeter = params.get("meter") || "";

  const [step, setStep] = useState(1);
  const [meterNumber, setMeterNumber] = useState(initialMeter);
  const [searchInput, setSearchInput] = useState(initialMeter);

  const [amount, setAmount] = useState<string>("50");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "airtel_money" | "orange_money" | "card">("card");
  const [phone, setPhone] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");

  const [copied, setCopied] = useState(false);
  const [failureToast, setFailureToast] = useState<{ message: string } | null>(null);

  const { data: meter, isLoading: isLookingUp, isError } = useLookupMeterByNumber(meterNumber, {
    ...authOptions,
    query: { enabled: meterNumber.length > 3, retry: false },
  });

  const createRechargeMutation = useCreateRecharge({
    ...authOptions,
    mutation: {
      onSuccess: (data) => {
        // The API may return 201 but with paymentStatus === "failed" if the AMI errored
        if ((data as any)?.paymentStatus === "failed") {
          setFailureToast({ message: "The AMI system could not generate a token. No charge was applied. Please check your meter credentials in Settings and try again." });
          return;
        }
        setStep(3);
        queryClient.invalidateQueries({ queryKey: getGetRechargesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMetersQueryKey() });
      },
      onError: () => {
        setFailureToast({ message: "Token generation failed. The AMI vending API did not respond correctly. No charge was applied. Please try again." });
      },
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) setMeterNumber(searchInput.trim());
  };

  const handlePayment = (e: React.FormEvent) => {
    e.preventDefault();
    createRechargeMutation.mutate({
      data: {
        meterNumber: meter!.meterNumber,
        amount: parseFloat(amount),
        paymentMethod,
        phoneNumber: paymentMethod.includes("money") ? phone : undefined,
        cardNumber: paymentMethod === "card" ? cardNumber : undefined,
        cardExpiry: paymentMethod === "card" ? expiry : undefined,
        cardCvv: paymentMethod === "card" ? cvv : undefined,
      },
    });
  };

  const handleCopy = (token: string) => {
    navigator.clipboard.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    if (!createRechargeMutation.data || !meter) return;
    const r = createRechargeMutation.data;
    const html = generateReceiptHTML({
      rechargeId: r.id,
      meterNumber: r.meterNumber,
      location: meter.location,
      ownerName: (meter as any).userName ?? user?.name ?? null,
      amount: Number(r.amount),
      units: Number(r.units),
      token: r.token,
      paymentMethod: r.paymentMethod,
      createdAt: r.createdAt,
    });
    const win = window.open("", "_blank", "width=400,height=600");
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 300);
  };

  const resetFlow = () => {
    setStep(1);
    setMeterNumber("");
    setSearchInput("");
    createRechargeMutation.reset();
  };

  const rechargeData = createRechargeMutation.data;
  const isApiError = createRechargeMutation.isError || (rechargeData && rechargeData.paymentStatus === "failed");

  return (
    <>
      {/* Failure notification toast */}
      <AnimatePresence>
        {failureToast && (
          <FailureToast
            message={failureToast.message}
            onClose={() => setFailureToast(null)}
          />
        )}
      </AnimatePresence>

    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      <div className="text-center space-y-2 mb-10">
        <h1 className="text-4xl font-display font-bold text-white tracking-tight">Recharge Meter</h1>
        <p className="text-muted-foreground text-lg">Purchase water tokens instantly</p>
      </div>

      {/* Stepper */}
      <div className="flex items-center justify-center mb-10">
        <div className="flex items-center">
          {[1, 2, 3].map((s, i) => (
            <div key={s} className="flex items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all ${
                s < step ? "bg-primary text-white" :
                s === step && s < 3 ? "bg-primary text-white shadow-[0_0_15px_rgba(13,148,136,0.5)]" :
                s === 3 && step === 3 ? "bg-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.5)]" :
                "bg-white/10 text-white/50"
              }`}>
                {s < step ? <CheckCircle2 className="w-5 h-5" /> : s}
              </div>
              {i < 2 && (
                <div className={`w-16 md:w-28 h-1 mx-2 rounded-full transition-all ${step > s ? "bg-primary" : "bg-white/10"}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">

        {/* ── STEP 1: Meter Lookup ── */}
        {step === 1 && (
          <motion.div key="step1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
            <Card className="bg-[#0B1120]/80 backdrop-blur-xl border-white/10 max-w-xl mx-auto">
              <CardHeader>
                <CardTitle className="text-2xl text-center">Find Your Meter</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <form onSubmit={handleSearch} className="flex gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      className="pl-12 h-14 text-lg bg-black/40 border-white/20"
                      placeholder="Enter Meter Number"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                    />
                  </div>
                  <Button type="submit" className="h-14 px-8 text-lg" disabled={isLookingUp}>
                    {isLookingUp ? <Loader2 className="w-5 h-5 animate-spin" /> : "Lookup"}
                  </Button>
                </form>

                {isError && (
                  <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-center flex items-center gap-3 justify-center">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    Meter not found. Please check the number and try again.
                  </div>
                )}

                {meter && !isError && !isLookingUp && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-6 bg-white/5 border border-white/10 rounded-2xl">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Meter Confirmed</div>
                        <div className="font-display font-bold text-xl text-white">{meter.location}</div>
                        <div className="font-mono text-primary mt-1 text-lg tracking-widest">{meter.meterNumber}</div>
                        {(meter as any).userName && (
                          <div className="text-sm text-muted-foreground mt-1">Owner: {(meter as any).userName}</div>
                        )}
                      </div>
                      <Badge variant="success" className="capitalize">{meter.status}</Badge>
                    </div>

                    <div className="pt-4 border-t border-white/5 mt-4 grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Current Balance</div>
                        <div className="font-bold text-white">{formatCubicMeters(meter.balance)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Meter Status</div>
                        <div className="font-bold text-emerald-400 capitalize">{meter.status}</div>
                      </div>
                    </div>

                    <Button className="w-full mt-6 h-12 text-base group" onClick={() => setStep(2)}>
                      Continue to Payment <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* ── STEP 2: Amount & Payment ── */}
        {step === 2 && meter && (
          <motion.div key="step2" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2">
                <Card className="bg-[#0B1120]/80 backdrop-blur-xl border-white/10 h-full">
                  <CardHeader>
                    <CardTitle className="text-2xl text-white">Payment Details</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handlePayment} className="space-y-8">
                      {/* Amount */}
                      <div>
                        <Label className="text-base mb-3 block">Select Amount (XAF)</Label>
                        <div className="grid grid-cols-3 gap-3">
                          {["1000", "2500", "5000"].map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setAmount(val)}
                              className={`h-14 rounded-xl border-2 text-lg font-bold transition-all ${
                                amount === val
                                  ? "border-primary bg-primary/10 text-primary shadow-[0_0_15px_rgba(13,148,136,0.2)]"
                                  : "border-white/10 bg-black/20 text-white hover:border-white/30"
                              }`}
                            >
                              {parseInt(val).toLocaleString()}
                            </button>
                          ))}
                        </div>
                        <div className="mt-3 relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-sm">XAF</span>
                          <Input
                            type="number"
                            min="1"
                            className="pl-14 h-12 bg-black/40 border-white/10"
                            placeholder="Custom Amount"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                          />
                        </div>
                      </div>

                      {/* Payment Method */}
                      <div>
                        <Label className="text-base mb-3 block">Payment Method</Label>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                          {[
                            { id: "card", icon: CreditCard, label: "Card" },
                            { id: "airtel_money", icon: Smartphone, label: "Airtel" },
                            { id: "orange_money", icon: Smartphone, label: "Orange" },
                            { id: "cash", icon: Banknote, label: "Cash" },
                          ].map((m) => (
                            <div
                              key={m.id}
                              onClick={() => setPaymentMethod(m.id as any)}
                              className={`cursor-pointer rounded-xl border-2 p-4 flex flex-col items-center justify-center gap-2 transition-all ${
                                paymentMethod === m.id
                                  ? "border-primary bg-primary/10 text-primary shadow-[0_0_15px_rgba(13,148,136,0.2)]"
                                  : "border-white/10 bg-black/20 text-muted-foreground hover:border-white/30 hover:text-white"
                              }`}
                            >
                              <m.icon className="w-6 h-6" />
                              <span className="text-xs font-semibold uppercase">{m.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Dynamic Fields */}
                      <AnimatePresence mode="popLayout">
                        {paymentMethod === "card" && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-4 overflow-hidden">
                            <div>
                              <Label>Card Number</Label>
                              <Input placeholder="0000 0000 0000 0000" className="bg-black/40 border-white/10" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} required />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <Label>Expiry Date</Label>
                                <Input placeholder="MM/YY" className="bg-black/40 border-white/10" value={expiry} onChange={(e) => setExpiry(e.target.value)} required />
                              </div>
                              <div>
                                <Label>CVV</Label>
                                <Input type="password" placeholder="123" className="bg-black/40 border-white/10" value={cvv} onChange={(e) => setCvv(e.target.value)} required />
                              </div>
                            </div>
                          </motion.div>
                        )}
                        {paymentMethod.includes("money") && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-4 overflow-hidden">
                            <div>
                              <Label>Mobile Number</Label>
                              <Input placeholder="+237 6XX XXX XXX" className="bg-black/40 border-white/10" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <Button
                        type="submit"
                        className="w-full h-14 text-lg mt-8 shadow-primary/30"
                        disabled={createRechargeMutation.isPending || !amount || parseFloat(amount) <= 0}
                      >
                        {createRechargeMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                        {createRechargeMutation.isPending
                          ? "Generating Token..."
                          : `Pay ${parseFloat(amount || "0").toLocaleString()} XAF`}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </div>

              {/* Order Summary */}
              <div>
                <Card className="bg-gradient-to-b from-[#111827] to-[#0B1120] border-white/10 sticky top-24">
                  <CardHeader>
                    <CardTitle className="text-xl text-white">Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Meter</div>
                      <div className="font-mono text-white bg-black/40 p-3 rounded-lg border border-white/5 tracking-widest">{meter.meterNumber}</div>
                      <div className="text-sm text-muted-foreground mt-2">{meter.location}</div>
                    </div>

                    <div className="pt-6 border-t border-white/10">
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-muted-foreground">Amount</span>
                        <span className="text-white font-medium">{parseFloat(amount || "0").toLocaleString()} XAF</span>
                      </div>
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-muted-foreground">Fee</span>
                        <span className="text-white font-medium">0 XAF</span>
                      </div>
                      <div className="flex justify-between items-center pt-3 border-t border-white/5 mt-3">
                        <span className="text-white font-bold">Total</span>
                        <span className="text-2xl text-primary font-bold font-display">{parseFloat(amount || "0").toLocaleString()} XAF</span>
                      </div>
                    </div>

                    <div className="bg-primary/10 border border-primary/20 rounded-xl p-4">
                      <p className="text-xs text-primary text-center">
                        Estimated credit:<br />
                        <strong className="text-base">{formatCubicMeters(parseFloat(amount || "0") / 500)}</strong>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="w-full text-sm text-muted-foreground hover:text-white transition-colors flex items-center justify-center gap-2 mt-2"
                    >
                      ← Change meter
                    </button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── STEP 3: Token Confirmation ── */}
        {step === 3 && rechargeData && (
          <motion.div key="step3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <div className="max-w-lg mx-auto space-y-4">

              {/* Success / Error header */}
              {isApiError ? (
                <Card className="border-destructive/40 bg-[#0B1120]/90 backdrop-blur-xl text-center">
                  <CardContent className="pt-10 pb-8 px-8">
                    <div className="w-20 h-20 bg-destructive/20 rounded-full flex items-center justify-center mx-auto mb-5">
                      <AlertCircle className="w-10 h-10 text-destructive" />
                    </div>
                    <h2 className="text-2xl font-display font-bold text-white mb-2">Token Generation Failed</h2>
                    <p className="text-muted-foreground mb-6">The AMI API could not generate a token. Your payment has not been charged. Please try again.</p>
                    <Button className="w-full" onClick={resetFlow}>Try Again</Button>
                  </CardContent>
                </Card>
              ) : (
                <>
                  {/* Success Card */}
                  <Card className="border-emerald-500/30 bg-[#0B1120]/90 backdrop-blur-xl shadow-2xl shadow-emerald-500/10">
                    <CardContent className="pt-10 pb-8 px-8">
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 200, damping: 20 }}
                        className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-5"
                      >
                        <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                      </motion.div>

                      <h2 className="text-3xl font-display font-bold text-white mb-1 text-center">Payment Successful!</h2>
                      <p className="text-muted-foreground mb-6 text-center">Token generated and verified by the AMI system.</p>

                      {/* Token Display */}
                      <div className="bg-black/60 border border-emerald-500/30 rounded-2xl p-6 mb-6 relative">
                        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-3 font-semibold text-center">
                          🔑 Recharge Token
                        </div>
                        <div className="text-3xl md:text-4xl font-mono font-black text-emerald-400 tracking-widest break-all leading-loose text-center">
                          {rechargeData.token.match(/.{1,4}/g)?.join(" - ")}
                        </div>
                        <p className="text-xs text-muted-foreground text-center mt-3">
                          Enter this code on your meter keypad, then press <strong className="text-white">#</strong>
                        </p>

                        <button
                          onClick={() => handleCopy(rechargeData.token)}
                          className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-secondary border border-white/10 px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 hover:bg-secondary/80 transition-colors shadow-lg whitespace-nowrap"
                        >
                          {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                          {copied ? "Copied!" : "Copy Token"}
                        </button>
                      </div>

                      {/* Transaction Details */}
                      <div className="mt-8 grid grid-cols-2 gap-3 text-sm">
                        <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                          <div className="text-xs text-muted-foreground mb-1">Transaction Ref</div>
                          <div className="font-mono font-bold text-white">#{String(rechargeData.id).padStart(8, "0")}</div>
                        </div>
                        <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                          <div className="text-xs text-muted-foreground mb-1">Date & Time</div>
                          <div className="font-bold text-white text-xs">{new Date(rechargeData.createdAt).toLocaleString("fr-CM")}</div>
                        </div>
                        <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                          <div className="text-xs text-muted-foreground mb-1">Amount Paid</div>
                          <div className="font-bold text-white">{Number(rechargeData.amount).toLocaleString()} XAF</div>
                        </div>
                        <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                          <div className="text-xs text-muted-foreground mb-1">Units Credited</div>
                          <div className="font-bold text-emerald-400">{formatCubicMeters(Number(rechargeData.units))}</div>
                        </div>
                        <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                          <div className="text-xs text-muted-foreground mb-1">Meter</div>
                          <div className="font-mono font-bold text-white text-xs">{rechargeData.meterNumber}</div>
                        </div>
                        <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                          <div className="text-xs text-muted-foreground mb-1">Payment Method</div>
                          <div className="font-bold text-white capitalize">{rechargeData.paymentMethod.replace("_", " ")}</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-3 gap-3">
                    <Button
                      variant="outline"
                      className="flex items-center gap-2 justify-center"
                      onClick={handlePrint}
                    >
                      <Printer className="w-4 h-4" />
                      Print Receipt
                    </Button>
                    <Button variant="outline" className="justify-center" onClick={resetFlow}>
                      Recharge Another
                    </Button>
                    <Button className="justify-center" onClick={() => (window.location.href = "/dashboard")}>
                      Dashboard
                    </Button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
    </>
  );
}
