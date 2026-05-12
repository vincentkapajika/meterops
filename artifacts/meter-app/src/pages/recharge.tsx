import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLookupMeterByNumber, useCreateRecharge, getGetRechargesQueryKey, getGetMetersQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label, Badge } from "@/components/ui-components";
import { Search, CreditCard, Smartphone, Banknote, CheckCircle2, ArrowRight, Loader2, Copy } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatCurrency, formatCubicMeters } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";

export default function Recharge() {
  const { authOptions } = useAuth();
  const queryClient = useQueryClient();
  
  // Extract initial meter from URL if present
  const params = new URLSearchParams(window.location.search);
  const initialMeter = params.get('meter') || "";
  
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

  // Meter lookup hook (manual trigger by updating meterNumber state)
  const { data: meter, isLoading: isLookingUp, isError, error } = useLookupMeterByNumber(meterNumber, {
    ...authOptions,
    query: {
      enabled: meterNumber.length > 3,
      retry: false
    }
  });

  const createRechargeMutation = useCreateRecharge({
    ...authOptions,
    mutation: {
      onSuccess: () => {
        setStep(3);
        // Invalidate recharges and meters so both dashboards refresh
        queryClient.invalidateQueries({ queryKey: getGetRechargesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMetersQueryKey() });
      }
    }
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setMeterNumber(searchInput.trim());
    }
  };

  const handlePayment = (e: React.FormEvent) => {
    e.preventDefault();
    createRechargeMutation.mutate({
      data: {
        meterNumber: meter!.meterNumber,
        amount: parseFloat(amount),
        paymentMethod,
        phoneNumber: paymentMethod.includes('money') ? phone : undefined,
        cardNumber: paymentMethod === 'card' ? cardNumber : undefined,
        cardExpiry: paymentMethod === 'card' ? expiry : undefined,
        cardCvv: paymentMethod === 'card' ? cvv : undefined,
      }
    });
  };

  const handleCopy = (token: string) => {
    navigator.clipboard.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      <div className="text-center space-y-2 mb-10">
        <h1 className="text-4xl font-display font-bold text-white tracking-tight">Recharge Meter</h1>
        <p className="text-muted-foreground text-lg">Purchase water tokens instantly</p>
      </div>

      {/* Stepper */}
      <div className="flex items-center justify-center mb-10">
        <div className="flex items-center">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${step >= 1 ? 'bg-primary text-primary-foreground shadow-[0_0_15px_rgba(13,148,136,0.5)]' : 'bg-white/10 text-white/50'}`}>1</div>
          <div className={`w-16 md:w-32 h-1 mx-2 rounded-full ${step >= 2 ? 'bg-primary' : 'bg-white/10'}`}></div>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${step >= 2 ? 'bg-primary text-primary-foreground shadow-[0_0_15px_rgba(13,148,136,0.5)]' : 'bg-white/10 text-white/50'}`}>2</div>
          <div className={`w-16 md:w-32 h-1 mx-2 rounded-full ${step >= 3 ? 'bg-primary' : 'bg-white/10'}`}></div>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${step >= 3 ? 'bg-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.5)]' : 'bg-white/10 text-white/50'}`}>3</div>
        </div>
      </div>

      <AnimatePresence mode="wait">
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
                      placeholder="Enter 11-digit Meter Number" 
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                    />
                  </div>
                  <Button type="submit" className="h-14 px-8 text-lg" disabled={isLookingUp}>
                    {isLookingUp ? <Loader2 className="w-5 h-5 animate-spin" /> : "Lookup"}
                  </Button>
                </form>

                {isError && (
                  <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-center">
                    Meter not found. Please check the number and try again.
                  </div>
                )}

                {meter && !isError && !isLookingUp && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-6 bg-white/5 border border-white/10 rounded-2xl">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Meter Details</div>
                        <div className="font-display font-bold text-xl text-white">{meter.location}</div>
                        <div className="font-mono text-primary mt-1">{meter.meterNumber}</div>
                      </div>
                      <Badge variant="success" className="capitalize">{meter.status}</Badge>
                    </div>
                    
                    <div className="pt-4 border-t border-white/5 mt-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Current Balance</span>
                        <span className="font-bold text-white">{formatCubicMeters(meter.balance)}</span>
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
                      {/* Amount Selection */}
                      <div>
                        <Label className="text-base mb-3 block">Select Amount (USD)</Label>
                        <div className="grid grid-cols-3 gap-3">
                          {['20', '50', '100'].map(val => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setAmount(val)}
                              className={`h-14 rounded-xl border-2 text-lg font-bold transition-all ${amount === val ? 'border-primary bg-primary/10 text-primary shadow-[0_0_15px_rgba(13,148,136,0.2)]' : 'border-white/10 bg-black/20 text-white hover:border-white/30'}`}
                            >
                              ${val}
                            </button>
                          ))}
                        </div>
                        <div className="mt-3 relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">$</span>
                          <Input type="number" min="1" className="pl-8 h-12 bg-black/40 border-white/10" placeholder="Custom Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
                        </div>
                      </div>

                      {/* Payment Method */}
                      <div>
                         <Label className="text-base mb-3 block">Payment Method</Label>
                         <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                           {[
                             { id: 'card', icon: CreditCard, label: 'Card' },
                             { id: 'airtel_money', icon: Smartphone, label: 'Airtel' },
                             { id: 'orange_money', icon: Smartphone, label: 'Orange' },
                             { id: 'cash', icon: Banknote, label: 'Cash' }
                           ].map(m => (
                             <div 
                               key={m.id}
                               onClick={() => setPaymentMethod(m.id as any)}
                               className={`cursor-pointer rounded-xl border-2 p-4 flex flex-col items-center justify-center gap-2 transition-all ${paymentMethod === m.id ? 'border-primary bg-primary/10 text-primary shadow-[0_0_15px_rgba(13,148,136,0.2)]' : 'border-white/10 bg-black/20 text-muted-foreground hover:border-white/30 hover:text-white'}`}
                             >
                               <m.icon className="w-6 h-6" />
                               <span className="text-xs font-semibold uppercase">{m.label}</span>
                             </div>
                           ))}
                         </div>
                      </div>

                      {/* Dynamic Fields */}
                      <AnimatePresence mode="popLayout">
                        {paymentMethod === 'card' && (
                           <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-4 overflow-hidden">
                             <div>
                               <Label>Card Number</Label>
                               <Input placeholder="0000 0000 0000 0000" className="bg-black/40 border-white/10" value={cardNumber} onChange={e => setCardNumber(e.target.value)} required />
                             </div>
                             <div className="grid grid-cols-2 gap-4">
                               <div>
                                 <Label>Expiry Date</Label>
                                 <Input placeholder="MM/YY" className="bg-black/40 border-white/10" value={expiry} onChange={e => setExpiry(e.target.value)} required />
                               </div>
                               <div>
                                 <Label>CVV</Label>
                                 <Input type="password" placeholder="123" className="bg-black/40 border-white/10" value={cvv} onChange={e => setCvv(e.target.value)} required />
                               </div>
                             </div>
                           </motion.div>
                        )}
                        {paymentMethod.includes('money') && (
                           <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-4 overflow-hidden">
                             <div>
                               <Label>Mobile Number</Label>
                               <Input placeholder="+1 234 567 890" className="bg-black/40 border-white/10" value={phone} onChange={e => setPhone(e.target.value)} required />
                             </div>
                           </motion.div>
                        )}
                      </AnimatePresence>

                      <Button type="submit" className="w-full h-14 text-lg mt-8 shadow-primary/30" disabled={createRechargeMutation.isPending || !amount || parseFloat(amount) <= 0}>
                        {createRechargeMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                        {createRechargeMutation.isPending ? "Processing..." : `Pay ${formatCurrency(parseFloat(amount || "0"))}`}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </div>

              {/* Order Summary */}
              <div>
                <Card className="bg-gradient-to-b from-[#111827] to-[#0B1120] border-white/10 h-full sticky top-24">
                  <CardHeader>
                    <CardTitle className="text-xl text-white">Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                       <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Meter</div>
                       <div className="font-mono text-white bg-black/40 p-3 rounded-lg border border-white/5">{meter.meterNumber}</div>
                       <div className="text-sm text-muted-foreground mt-2">{meter.location}</div>
                    </div>
                    
                    <div className="pt-6 border-t border-white/10">
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-muted-foreground">Amount</span>
                        <span className="text-white font-medium">{formatCurrency(parseFloat(amount || "0"))}</span>
                      </div>
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-muted-foreground">Fee</span>
                        <span className="text-white font-medium">$0.00</span>
                      </div>
                      <div className="flex justify-between items-center pt-3 border-t border-white/5 mt-3">
                        <span className="text-white font-bold">Total</span>
                        <span className="text-2xl text-primary font-bold font-display">{formatCurrency(parseFloat(amount || "0"))}</span>
                      </div>
                    </div>
                    
                    <div className="bg-primary/10 border border-primary/20 rounded-xl p-4 mt-6">
                      <p className="text-xs text-primary text-center">You will receive an approximate credit of <br/><strong className="text-base">{formatCubicMeters(parseFloat(amount || "0") * 1.2)}</strong></p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </motion.div>
        )}

        {step === 3 && createRechargeMutation.data && (
           <motion.div key="step3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
             <Card className="max-w-md mx-auto text-center border-emerald-500/30 bg-[#0B1120]/90 backdrop-blur-xl shadow-2xl shadow-emerald-500/10">
               <CardContent className="pt-12 pb-10 px-8">
                 <motion.div 
                   initial={{ scale: 0 }} 
                   animate={{ scale: 1 }} 
                   transition={{ type: "spring", stiffness: 200, damping: 20 }}
                   className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6"
                 >
                   <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                 </motion.div>
                 
                 <h2 className="text-3xl font-display font-bold text-white mb-2">Payment Successful!</h2>
                 <p className="text-muted-foreground mb-8">Your token has been generated successfully.</p>
                 
                 <div className="bg-black/60 border border-white/10 rounded-2xl p-6 mb-8 relative">
                   <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2 font-semibold">Your Recharge Token</div>
                   <div className="text-4xl md:text-5xl font-mono font-bold text-primary tracking-widest text-glow break-all leading-tight">
                     {createRechargeMutation.data.token.match(/.{1,4}/g)?.join('-')}
                   </div>
                   
                   <button 
                     onClick={() => handleCopy(createRechargeMutation.data!.token)}
                     className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-secondary border border-white/10 px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 hover:bg-secondary/80 transition-colors shadow-lg"
                   >
                     {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                     {copied ? "Copied!" : "Copy Token"}
                   </button>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-4 text-left p-4 bg-white/5 rounded-xl border border-white/5 mb-8">
                   <div>
                     <div className="text-xs text-muted-foreground">Amount Paid</div>
                     <div className="font-bold text-white">{formatCurrency(Number(createRechargeMutation.data.amount))}</div>
                   </div>
                   <div>
                     <div className="text-xs text-muted-foreground">Units Credited</div>
                     <div className="font-bold text-emerald-400">{formatCubicMeters(createRechargeMutation.data.units)}</div>
                   </div>
                 </div>
                 
                 <div className="flex gap-4">
                   <Button variant="outline" className="flex-1" onClick={() => { setStep(1); setMeterNumber(""); setSearchInput(""); createRechargeMutation.reset(); }}>
                     Recharge Another
                   </Button>
                   <Button className="flex-1" onClick={() => window.location.href = `/dashboard`}>
                     Back to Dashboard
                   </Button>
                 </div>
               </CardContent>
             </Card>
           </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
