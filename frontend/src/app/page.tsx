"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Car,
  TrendingDown,
  BarChart3,
  Loader2,
  GitCompare,
  Search,
  FileSpreadsheet,
  Tag,
  Sliders,
  History,
  Download,
  Trash2,
} from "lucide-react";

import type {
  CarFormData,
  DepreciationPoint,
  FilterHierarchy,
  MetadataInfo,
  PredictionResult,
  SavedValuation,
} from "@/types/car";
import EmiCalculator from "@/components/EmiCalculator";
import CompareTab from "@/components/CompareTab";
import BudgetFinderTab from "@/components/BudgetFinderTab";
import BatchPredictTab from "@/components/BatchPredictTab";
import InsightsTab from "@/components/InsightsTab";

type ActiveTab = "predictor" | "compare" | "finder" | "batch" | "insights";

const HISTORY_STORAGE_KEY = "autopredict_valuation_history_v1";

export default function Home() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("predictor");

  const [filters, setFilters] = useState<FilterHierarchy>({});
  const [metadata, setMetadata] = useState<MetadataInfo>({
    cities: ["Mumbai", "New Delhi", "Bengaluru", "Pune", "Hyderabad", "Chennai", "Kolkata", "Ahmedabad"],
    fuel_types: ["Petrol", "Diesel", "CNG", "Electric", "Hybrid"],
    transmissions: ["Manual", "Automatic"],
    year_min: 2005,
    year_max: 2025,
  });
  const [dashboardData, setDashboardData] = useState<any>({});
  const [modelInsights, setModelInsights] = useState<any>({});

  const [formData, setFormData] = useState<CarFormData>({
    Brand: "",
    Car_Model: "",
    Car_Variant: "",
    Year: 2019,
    KM_Driven: 45000,
    Fuel_Type: "Petrol",
    Transmission_Type: "Manual",
    Owner_Count: 1,
    City: "Mumbai",
    asking_price_lakhs: "",
  });
  const [annualKm, setAnnualKm] = useState(10000);

  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [depreciationData, setDepreciationData] = useState<DepreciationPoint[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<SavedValuation[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) setHistory(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }

    const fetchData = async () => {
      try {
        const [filtersRes, metaRes, dashRes, insightsRes] = await Promise.all([
          fetch(`${process.env.NEXT_PUBLIC_API_URL}/filters`),
          fetch(`${process.env.NEXT_PUBLIC_API_URL}/metadata`),
          fetch(`${process.env.NEXT_PUBLIC_API_URL}/dashboard-data`),
          fetch(`${process.env.NEXT_PUBLIC_API_URL}/model-insights`),
        ]);

        if (filtersRes.ok) {
          const filtersJson: FilterHierarchy = await filtersRes.json();
          setFilters(filtersJson);

          const firstBrand = Object.keys(filtersJson).sort()[0];
          if (firstBrand) {
            const firstModel = Object.keys(filtersJson[firstBrand]).sort()[0];
            const firstVariant = (filtersJson[firstBrand][firstModel] || []).slice().sort()[0] || "";
            setFormData((prev) => ({
              ...prev,
              Brand: firstBrand,
              Car_Model: firstModel,
              Car_Variant: firstVariant,
            }));
          }
        }

        if (metaRes.ok) {
          setMetadata(await metaRes.json());
        }
        if (dashRes.ok) {
          setDashboardData(await dashRes.json());
        }
        if (insightsRes.ok) {
          setModelInsights(await insightsRes.json());
        }
      } catch (err) {
        console.error("Failed to fetch initial data", err);
      }
    };
    fetchData();
  }, []);

  const persistHistory = (items: SavedValuation[]) => {
    setHistory(items);
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  };

  const handleBrandChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const brand = e.target.value;
    const firstModel = Object.keys(filters[brand] || {}).sort()[0] || "";
    const firstVariant = (filters[brand]?.[firstModel] || []).slice().sort()[0] || "";
    setFormData((prev) => ({ ...prev, Brand: brand, Car_Model: firstModel, Car_Variant: firstVariant }));
  };

  const handleModelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const model = e.target.value;
    const firstVariant = (filters[formData.Brand]?.[model] || []).slice().sort()[0] || "";
    setFormData((prev) => ({ ...prev, Car_Model: model, Car_Variant: firstVariant }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === "asking_price_lakhs") {
      setFormData((prev) => ({ ...prev, asking_price_lakhs: value === "" ? "" : parseFloat(value) }));
      return;
    }
    setFormData((prev) => ({
      ...prev,
      [name]: ["Year", "KM_Driven", "Owner_Count"].includes(name) ? parseInt(value) || 0 : value,
    }));
  };

  const runPrediction = async (targetCar: CarFormData, targetAnnualKm: number) => {
    setIsLoading(true);
    setError(null);
    setResult(null);
    setDepreciationData([]);

    const payload = {
      Year: targetCar.Year,
      Car_Model: targetCar.Car_Model,
      Car_Variant: targetCar.Car_Variant,
      KM_Driven: targetCar.KM_Driven,
      Fuel_Type: targetCar.Fuel_Type,
      Transmission_Type: targetCar.Transmission_Type,
      Owner_Count: targetCar.Owner_Count,
      City: targetCar.City,
      asking_price_lakhs:
        targetCar.asking_price_lakhs !== "" && targetCar.asking_price_lakhs !== undefined
          ? Number(targetCar.asking_price_lakhs)
          : null,
    };

    try {
      const [res, depRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/predict`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }),
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/predict-depreciation`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, annual_km: targetAnnualKm }),
        }),
      ]);

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Failed to predict price.");
      }

      const predData: PredictionResult = await res.json();
      setResult(predData);

      if (depRes.ok) {
        const depData = await depRes.json();
        setDepreciationData(depData.depreciation_curve || []);
      }

      const entry: SavedValuation = {
        id: `${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        car: targetCar,
        predicted_price_lakhs: predData.predicted_price_lakhs,
        range_low_lakhs: predData.range_low_lakhs,
        range_high_lakhs: predData.range_high_lakhs,
      };
      persistHistory([entry, ...history].slice(0, 6));
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runPrediction(formData, annualKm);
  };

  const handleExportReport = () => {
    if (!result) return;
    const report = {
      generated_at: new Date().toISOString(),
      vehicle: formData,
      valuation: {
        predicted_price_lakhs: result.predicted_price_lakhs,
        predicted_price_inr: result.predicted_price_inr,
        fair_range_lakhs: [result.range_low_lakhs, result.range_high_lakhs],
        deal_evaluation: result.deal_evaluation || null,
      },
      depreciation_5yr: depreciationData,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${formData.Car_Model.replace(/\s+/g, "_")}_${formData.Year}_valuation.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSelectCarFromFinder = (car: CarFormData) => {
    setFormData({ ...car, asking_price_lakhs: "" });
    setActiveTab("predictor");
    runPrediction(car, annualKm);
  };

  const dealBadgeColors: Record<string, string> = {
    "Great Deal": "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    "Fair Price": "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
    "Slightly High": "bg-amber-500/20 text-amber-300 border-amber-500/40",
    Overpriced: "bg-red-500/20 text-red-300 border-red-500/40",
  };

  const inputClassName =
    "mt-1 block w-full rounded-xl bg-slate-900/50 border border-slate-700/50 text-slate-100 px-4 py-3 shadow-inner focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all outline-none";

  const tabs: { id: ActiveTab; label: string; icon: any; activeClass: string }[] = [
    {
      id: "predictor",
      label: "Valuation Engine",
      icon: TrendingDown,
      activeClass: "bg-slate-800 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.1)] border border-slate-700",
    },
    {
      id: "compare",
      label: "Compare Cars",
      icon: GitCompare,
      activeClass: "bg-slate-800 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.1)] border border-slate-700",
    },
    {
      id: "finder",
      label: "Budget Finder",
      icon: Search,
      activeClass: "bg-slate-800 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.1)] border border-slate-700",
    },
    {
      id: "batch",
      label: "Batch CSV",
      icon: FileSpreadsheet,
      activeClass: "bg-slate-800 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.1)] border border-slate-700",
    },
    {
      id: "insights",
      label: "Market & ML Insights",
      icon: BarChart3,
      activeClass: "bg-slate-800 text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.1)] border border-slate-700",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 relative overflow-hidden font-sans pb-20">
      {/* Background glow effects */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-cyan-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-purple-600/10 blur-[120px] pointer-events-none" />

      {/* Header */}
      <div className="relative z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8 text-center">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <h1 className="text-5xl font-extrabold tracking-tight flex justify-center items-center gap-4 text-white mb-4">
              <Car className="h-12 w-12 text-cyan-400" />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500">
                AutoPredict AI
              </span>
            </h1>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              State-of-the-art machine learning algorithms forecasting the Indian used car market with high precision.
            </p>
          </motion.div>

          {/* Navigation Tabs */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex flex-wrap justify-center gap-2 mt-10"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-5 py-2.5 rounded-full font-medium text-sm flex items-center gap-2 transition-all duration-300 ${
                    activeTab === tab.id
                      ? tab.activeClass
                      : "bg-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-800/50"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </motion.div>
        </div>
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
        <AnimatePresence mode="wait">
          {activeTab === "predictor" && (
            <motion.div
              key="predictor"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.35 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* Form Column */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white/5 shadow-2xl">
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                      <label className="block text-sm font-medium text-slate-400 ml-1">Brand</label>
                      <select name="Brand" value={formData.Brand} onChange={handleBrandChange} required className={inputClassName}>
                        {Object.keys(filters)
                          .sort()
                          .map((b) => (
                            <option key={b} value={b} className="bg-slate-900">
                              {b}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-400 ml-1">Car Model</label>
                      <select name="Car_Model" value={formData.Car_Model} onChange={handleModelChange} required className={inputClassName}>
                        {Object.keys(filters[formData.Brand] || {})
                          .sort()
                          .map((m) => (
                            <option key={m} value={m} className="bg-slate-900">
                              {m}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-400 ml-1">Variant</label>
                      <select name="Car_Variant" value={formData.Car_Variant} onChange={handleChange} required className={inputClassName}>
                        {(filters[formData.Brand]?.[formData.Car_Model] || [])
                          .slice()
                          .sort()
                          .map((v) => (
                            <option key={v} value={v} className="bg-slate-900">
                              {v}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-400 ml-1">Year</label>
                        <input
                          type="number"
                          name="Year"
                          required
                          min={1990}
                          max={new Date().getFullYear()}
                          value={formData.Year}
                          onChange={handleChange}
                          className={inputClassName}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-400 ml-1">KM Driven</label>
                        <input
                          type="number"
                          name="KM_Driven"
                          required
                          min={0}
                          value={formData.KM_Driven}
                          onChange={handleChange}
                          className={inputClassName}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-400 ml-1">Fuel</label>
                        <select name="Fuel_Type" required value={formData.Fuel_Type} onChange={handleChange} className={inputClassName}>
                          {metadata.fuel_types.map((f) => (
                            <option key={f} value={f} className="bg-slate-900">
                              {f}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-400 ml-1">Transmission</label>
                        <select name="Transmission_Type" required value={formData.Transmission_Type} onChange={handleChange} className={inputClassName}>
                          {metadata.transmissions.map((t) => (
                            <option key={t} value={t} className="bg-slate-900">
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-400 ml-1">Owners</label>
                        <input
                          type="number"
                          name="Owner_Count"
                          required
                          min={1}
                          max={10}
                          value={formData.Owner_Count}
                          onChange={handleChange}
                          className={inputClassName}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-400 ml-1">City</label>
                        <input
                          type="text"
                          name="City"
                          list="city-options"
                          required
                          value={formData.City}
                          onChange={handleChange}
                          placeholder="Mumbai"
                          className={inputClassName}
                        />
                        <datalist id="city-options">
                          {metadata.cities.map((c) => (
                            <option key={c} value={c} />
                          ))}
                        </datalist>
                      </div>
                    </div>

                    {/* Deal Checker & Annual KM Slider */}
                    <div className="pt-2 border-t border-slate-700/50 space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-400 ml-1 flex items-center gap-1.5">
                          <Tag className="h-3.5 w-3.5 text-cyan-400" />
                          Seller Asking Price in Lakhs (Optional — Deal Check)
                        </label>
                        <input
                          type="number"
                          step="0.05"
                          min={0}
                          name="asking_price_lakhs"
                          placeholder="e.g. 6.25"
                          value={formData.asking_price_lakhs ?? ""}
                          onChange={handleChange}
                          className={inputClassName}
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs text-slate-400 mb-1">
                          <span className="flex items-center gap-1">
                            <Sliders className="h-3.5 w-3.5 text-cyan-400" /> Annual Usage Assumption
                          </span>
                          <span className="text-cyan-400 font-semibold">{annualKm.toLocaleString("en-IN")} km/yr</span>
                        </div>
                        <input
                          type="range"
                          min={5000}
                          max={25000}
                          step={2500}
                          value={annualKm}
                          onChange={(e) => setAnnualKm(Number(e.target.value))}
                          className="w-full accent-cyan-400"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className={`mt-4 w-full py-4 px-6 rounded-xl font-bold text-white bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)] transition-all flex items-center justify-center gap-2 ${
                        isLoading ? "opacity-75 cursor-not-allowed scale-[0.98]" : "active:scale-[0.98]"
                      }`}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="animate-spin h-5 w-5" /> Processing Engine...
                        </>
                      ) : (
                        "Generate Valuation"
                      )}
                    </button>
                  </form>

                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="mt-6 p-4 rounded-xl bg-red-900/30 border border-red-500/30 text-red-200 text-sm"
                    >
                      {error}
                    </motion.div>
                  )}
                </div>

                {/* Recent Valuations History */}
                {history.length > 0 && (
                  <div className="bg-slate-800/30 backdrop-blur-xl rounded-3xl p-6 border border-white/5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                        <History className="h-4 w-4 text-cyan-400" /> Recent Valuations
                      </h3>
                      <button
                        type="button"
                        onClick={() => persistHistory([])}
                        className="text-xs text-slate-500 hover:text-red-400 flex items-center gap-1"
                      >
                        <Trash2 className="h-3 w-3" /> Clear
                      </button>
                    </div>
                    <div className="space-y-2">
                      {history.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setFormData(item.car);
                            runPrediction(item.car, annualKm);
                          }}
                          className="w-full text-left px-3 py-2.5 rounded-xl bg-slate-900/50 hover:bg-slate-800/80 border border-white/5 flex items-center justify-between transition"
                        >
                          <div className="truncate pr-2">
                            <p className="text-xs font-semibold text-white truncate">
                              {item.car.Year} {item.car.Car_Model}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {item.car.City} • {item.car.KM_Driven.toLocaleString("en-IN")} km
                            </p>
                          </div>
                          <span className="text-sm font-bold text-cyan-400 shrink-0">
                            ₹{item.predicted_price_lakhs}L
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Results Column */}
              <div className="lg:col-span-7 space-y-6">
                {result ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                    className="space-y-6"
                  >
                    {/* Price Card + Confidence Range + Deal Badge */}
                    <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl border border-white/5 shadow-2xl overflow-hidden relative">
                      <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-purple-500/10 pointer-events-none" />
                      <div className="p-8 sm:p-10 text-center relative z-10">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs text-slate-400 uppercase tracking-widest">
                            AI Fair Market Valuation
                          </span>
                          <button
                            type="button"
                            onClick={handleExportReport}
                            className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 bg-slate-900/60 px-3 py-1.5 rounded-full border border-white/10"
                          >
                            <Download className="h-3.5 w-3.5" /> Export Report
                          </button>
                        </div>

                        <h2 className="text-6xl sm:text-7xl font-black bg-clip-text text-transparent bg-gradient-to-b from-white to-slate-400 drop-shadow-lg mt-2">
                          ₹{result.predicted_price_lakhs} <span className="text-3xl sm:text-4xl text-slate-500">Lakh</span>
                        </h2>

                        <div className="mt-4 flex flex-wrap justify-center gap-3">
                          <div className="bg-slate-900/50 rounded-full px-5 py-2 border border-white/5">
                            <p className="text-cyan-400 font-mono text-base">
                              ≈ ₹{result.predicted_price_inr.toLocaleString("en-IN")}
                            </p>
                          </div>
                          <div className="bg-slate-900/50 rounded-full px-5 py-2 border border-white/5">
                            <p className="text-slate-300 text-sm">
                              Fair Range:{" "}
                              <span className="text-white font-semibold">
                                ₹{result.range_low_lakhs}L – ₹{result.range_high_lakhs}L
                              </span>
                            </p>
                          </div>
                        </div>

                        {result.deal_evaluation && (
                          <div
                            className={`mt-5 inline-flex items-center gap-2 px-5 py-2 rounded-full border text-sm font-semibold ${
                              dealBadgeColors[result.deal_evaluation.verdict] || ""
                            }`}
                          >
                            <span>{result.deal_evaluation.verdict}</span>
                            <span className="opacity-80 text-xs">
                              (Asking ₹{result.deal_evaluation.asking_price_lakhs}L is{" "}
                              {result.deal_evaluation.diff_lakhs > 0 ? "+" : ""}
                              {result.deal_evaluation.diff_percent}% vs. AI estimate)
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Depreciation Chart */}
                    {depreciationData.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15 }}
                        className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl"
                      >
                        <div className="flex items-center justify-between mb-6">
                          <div>
                            <h3 className="text-xl font-bold text-white">Value Depreciation</h3>
                            <p className="text-sm text-slate-400 mt-1">
                              Projected over 5 years (+{annualKm.toLocaleString("en-IN")} km/year)
                            </p>
                          </div>
                          <div className="h-10 w-10 rounded-full bg-cyan-500/20 flex items-center justify-center border border-cyan-500/30">
                            <TrendingDown className="h-5 w-5 text-cyan-400" />
                          </div>
                        </div>

                        <div className="h-64 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={depreciationData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                              <XAxis
                                dataKey="year_offset"
                                tickFormatter={(val) => `+${val} Yrs`}
                                stroke="#94a3b8"
                                axisLine={false}
                                tickLine={false}
                                dy={10}
                              />
                              <YAxis
                                domain={["auto", "auto"]}
                                tickFormatter={(val) => `₹${val}L`}
                                stroke="#94a3b8"
                                axisLine={false}
                                tickLine={false}
                                dx={-10}
                              />
                              <RechartsTooltip
                                contentStyle={{
                                  backgroundColor: "#0f172a",
                                  borderColor: "#334155",
                                  borderRadius: "12px",
                                  color: "#f8fafc",
                                }}
                                itemStyle={{ color: "#22d3ee" }}
                                formatter={(value: any) => [`₹${value} Lakh`, "Projected Value"]}
                                labelFormatter={(label) => `In ${label} Years`}
                              />
                              <Line
                                type="monotone"
                                dataKey="predicted_price_lakhs"
                                stroke="#22d3ee"
                                strokeWidth={4}
                                dot={{ r: 5, fill: "#0f172a", stroke: "#22d3ee", strokeWidth: 2 }}
                                activeDot={{ r: 8, fill: "#22d3ee" }}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </motion.div>
                    )}

                    {/* What-If Sensitivity Analysis */}
                    {result.what_if && (
                      <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl space-y-5">
                        <h3 className="text-xl font-bold text-white">What-If Sensitivity</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <p className="text-xs text-slate-400 uppercase mb-2">Price Across Major Cities</p>
                            <div className="space-y-2">
                              {result.what_if.cities.map((c) => (
                                <div
                                  key={c.city}
                                  className="flex justify-between text-sm bg-slate-900/50 px-3 py-2 rounded-xl"
                                >
                                  <span className="text-slate-300">{c.city}</span>
                                  <span className="font-semibold text-cyan-400">₹{c.predicted_price_lakhs}L</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-4">
                            <div>
                              <p className="text-xs text-slate-400 uppercase mb-2">Transmission Impact</p>
                              <div className="grid grid-cols-2 gap-2">
                                {result.what_if.transmissions.map((t) => (
                                  <div key={t.transmission} className="bg-slate-900/50 p-3 rounded-xl text-center">
                                    <p className="text-xs text-slate-400">{t.transmission}</p>
                                    <p className="text-base font-bold text-white mt-0.5">
                                      ₹{t.predicted_price_lakhs}L
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div>
                              <p className="text-xs text-slate-400 uppercase mb-2">Mileage Sensitivity</p>
                              <div className="space-y-1.5">
                                {result.what_if.mileage.map((m) => (
                                  <div
                                    key={m.km_driven}
                                    className="flex justify-between text-xs bg-slate-900/50 px-3 py-2 rounded-xl"
                                  >
                                    <span className="text-slate-400">
                                      {m.km_driven.toLocaleString("en-IN")} km
                                    </span>
                                    <span className="font-semibold text-emerald-400">
                                      ₹{m.predicted_price_lakhs}L
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Comparable Market Listings */}
                    {result.comparables && result.comparables.length > 0 && (
                      <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl overflow-x-auto">
                        <h3 className="text-xl font-bold text-white mb-4">Comparable Market Listings</h3>
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-700 text-slate-400 uppercase">
                              <th className="py-2 pr-3">Year</th>
                              <th className="py-2 pr-3">Variant</th>
                              <th className="py-2 pr-3">KM</th>
                              <th className="py-2 pr-3">City</th>
                              <th className="py-2 text-right">Actual Price</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800 text-slate-300">
                            {result.comparables.map((comp, idx) => (
                              <tr key={idx}>
                                <td className="py-2.5 pr-3">{comp.Year}</td>
                                <td className="py-2.5 pr-3 font-medium text-white">{comp.Car_Variant}</td>
                                <td className="py-2.5 pr-3">{comp.KM_Driven.toLocaleString("en-IN")}</td>
                                <td className="py-2.5 pr-3">{comp.City}</td>
                                <td className="py-2.5 text-right font-bold text-cyan-400">
                                  ₹{comp.Actual_Price_Lakhs}L
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* EMI Calculator */}
                    <EmiCalculator priceInr={result.predicted_price_inr} />
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="h-full bg-slate-800/20 backdrop-blur-sm rounded-3xl border border-slate-700/50 border-dashed flex flex-col items-center justify-center p-12 text-center min-h-[500px]"
                  >
                    <div className="relative">
                      <div className="absolute inset-0 bg-cyan-500 blur-xl opacity-20 rounded-full" />
                      <Car className="h-20 w-20 text-slate-600 relative z-10" />
                    </div>
                    <h3 className="text-2xl font-semibold text-slate-300 mt-6">Awaiting Input</h3>
                    <p className="text-slate-500 mt-3 max-w-sm text-lg">
                      Initialize the AI valuation engine by submitting the vehicle parameters.
                    </p>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === "compare" && (
            <motion.div key="compare" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <CompareTab filters={filters} metadata={metadata} />
            </motion.div>
          )}

          {activeTab === "finder" && (
            <motion.div key="finder" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <BudgetFinderTab metadata={metadata} onSelectCar={handleSelectCarFromFinder} />
            </motion.div>
          )}

          {activeTab === "batch" && (
            <motion.div key="batch" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <BatchPredictTab />
            </motion.div>
          )}

          {activeTab === "insights" && (
            <motion.div key="insights" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <InsightsTab dashboardData={dashboardData} modelInsights={modelInsights} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
