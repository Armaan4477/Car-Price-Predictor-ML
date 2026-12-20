"use client";

import { useState } from "react";
import { Calculator } from "lucide-react";

interface EmiCalculatorProps {
  priceInr: number;
}

export default function EmiCalculator({ priceInr }: EmiCalculatorProps) {
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [interestRate, setInterestRate] = useState(9.5);
  const [tenureYears, setTenureYears] = useState(4);

  const downPayment = Math.round((priceInr * downPaymentPct) / 100);
  const loanAmount = Math.max(0, priceInr - downPayment);
  const monthlyRate = interestRate / 12 / 100;
  const months = tenureYears * 12;

  let emi = 0;
  if (loanAmount > 0 && months > 0) {
    if (monthlyRate === 0) {
      emi = loanAmount / months;
    } else {
      const factor = Math.pow(1 + monthlyRate, months);
      emi = (loanAmount * monthlyRate * factor) / (factor - 1);
    }
  }

  const totalPayable = emi * months;
  const totalInterest = Math.max(0, totalPayable - loanAmount);

  return (
    <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-xl font-bold text-white">EMI & Loan Estimator</h3>
          <p className="text-sm text-slate-400 mt-1">Monthly financing breakdown based on estimated value</p>
        </div>
        <div className="h-10 w-10 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
          <Calculator className="h-5 w-5 text-emerald-400" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <div>
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Down Payment</span>
            <span className="text-cyan-400 font-semibold">{downPaymentPct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={70}
            step={5}
            value={downPaymentPct}
            onChange={(e) => setDownPaymentPct(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />
          <p className="text-xs text-slate-500 mt-1">₹{downPayment.toLocaleString("en-IN")}</p>
        </div>

        <div>
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Interest Rate</span>
            <span className="text-cyan-400 font-semibold">{interestRate}% p.a.</span>
          </div>
          <input
            type="range"
            min={6}
            max={18}
            step={0.5}
            value={interestRate}
            onChange={(e) => setInterestRate(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Tenure</span>
            <span className="text-cyan-400 font-semibold">{tenureYears} Years</span>
          </div>
          <input
            type="range"
            min={1}
            max={7}
            step={1}
            value={tenureYears}
            onChange={(e) => setTenureYears(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-700/50 text-center">
        <div className="bg-slate-900/50 rounded-2xl p-4 border border-white/5">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Monthly EMI</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">
            ₹{Math.round(emi).toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-slate-900/50 rounded-2xl p-4 border border-white/5">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Principal Loan</p>
          <p className="text-lg font-semibold text-white mt-1">
            ₹{Math.round(loanAmount).toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-slate-900/50 rounded-2xl p-4 border border-white/5">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Total Interest</p>
          <p className="text-lg font-semibold text-amber-400 mt-1">
            ₹{Math.round(totalInterest).toLocaleString("en-IN")}
          </p>
        </div>
      </div>
    </div>
  );
}
