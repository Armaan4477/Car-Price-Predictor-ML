"use client";

import { useState, useEffect } from "react";
import { GitCompare, Plus, Trash2, Loader2 } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { CarFormData, FilterHierarchy, MetadataInfo } from "@/types/car";

interface CompareTabProps {
  filters: FilterHierarchy;
  metadata: MetadataInfo;
}

const COMPARE_COLORS = ["#22d3ee", "#a855f7", "#10b981"];

function buildDefaultCar(filters: FilterHierarchy, offset = 0): CarFormData {
  const brands = Object.keys(filters).sort();
  const brand = brands[Math.min(offset, Math.max(0, brands.length - 1))] || "";
  const models = Object.keys(filters[brand] || {}).sort();
  const model = models[0] || "";
  const variants = (filters[brand]?.[model] || []).slice().sort();
  const variant = variants[0] || "";
  return {
    Brand: brand,
    Car_Model: model,
    Car_Variant: variant,
    Year: 2019,
    KM_Driven: 40000,
    Fuel_Type: "Petrol",
    Transmission_Type: "Manual",
    Owner_Count: 1,
    City: "Mumbai",
  };
}

export default function CompareTab({ filters, metadata }: CompareTabProps) {
  const [cars, setCars] = useState<CarFormData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<any[]>([]);

  useEffect(() => {
    if (Object.keys(filters).length > 0 && cars.length === 0) {
      setCars([buildDefaultCar(filters, 0), buildDefaultCar(filters, 1)]);
    }
  }, [filters, cars.length]);

  const updateCar = (idx: number, patch: Partial<CarFormData>) => {
    setCars((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const handleBrandChange = (idx: number, brand: string) => {
    const firstModel = Object.keys(filters[brand] || {}).sort()[0] || "";
    const firstVariant = (filters[brand]?.[firstModel] || []).slice().sort()[0] || "";
    updateCar(idx, { Brand: brand, Car_Model: firstModel, Car_Variant: firstVariant });
  };

  const handleModelChange = (idx: number, model: string) => {
    const brand = cars[idx].Brand;
    const firstVariant = (filters[brand]?.[model] || []).slice().sort()[0] || "";
    updateCar(idx, { Car_Model: model, Car_Variant: firstVariant });
  };

  const addCar = () => {
    if (cars.length < 3) {
      setCars((prev) => [...prev, buildDefaultCar(filters, prev.length)]);
    }
  };

  const removeCar = (idx: number) => {
    if (cars.length > 2) {
      setCars((prev) => prev.filter((_, i) => i !== idx));
      setResults([]);
    }
  };

  const handleCompare = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const payload = {
        cars: cars.map(({ Brand: _b, ...rest }) => rest),
        annual_km: 10000,
      };
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/compare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Failed to compare cars.");
      }
      const data = await res.json();
      setResults(data.comparisons || []);
    } catch (err: any) {
      setError(err.message || "Comparison failed.");
    } finally {
      setIsLoading(false);
    }
  };

  // Merge depreciation curves for multi-line chart
  const chartData =
    results.length > 0
      ? [0, 1, 2, 3, 4, 5].map((offset) => {
          const point: Record<string, any> = { year_offset: offset };
          results.forEach((comp, idx) => {
            const found = comp.depreciation_curve.find((d: any) => d.year_offset === offset);
            point[`car_${idx}`] = found ? found.predicted_price_lakhs : null;
          });
          return point;
        })
      : [];

  const inputCls =
    "mt-1 block w-full rounded-xl bg-slate-900/60 border border-slate-700/60 text-slate-100 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cyan-500/40";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <GitCompare className="h-6 w-6 text-cyan-400" />
            Side-by-Side Vehicle Comparison
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Compare up to 3 vehicles on fair market value, confidence range, and 5-year depreciation.
          </p>
        </div>
        <div className="flex gap-3">
          {cars.length < 3 && (
            <button
              type="button"
              onClick={addCar}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 flex items-center gap-2 transition"
            >
              <Plus className="h-4 w-4" /> Add Vehicle
            </button>
          )}
          <button
            type="button"
            onClick={handleCompare}
            disabled={isLoading || cars.length === 0}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-semibold shadow-lg flex items-center gap-2 transition disabled:opacity-60"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitCompare className="h-4 w-4" />}
            Run Comparison
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-900/30 border border-red-500/30 text-red-200 text-sm">
          {error}
        </div>
      )}

      <div className={`grid grid-cols-1 ${cars.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"} gap-6`}>
        {cars.map((car, idx) => (
          <div
            key={idx}
            className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-6 border border-white/5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <span
                className="text-sm font-bold uppercase tracking-wider flex items-center gap-2"
                style={{ color: COMPARE_COLORS[idx] }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: COMPARE_COLORS[idx] }}
                />
                Vehicle {idx + 1}
              </span>
              {cars.length > 2 && (
                <button
                  type="button"
                  onClick={() => removeCar(idx)}
                  className="text-slate-500 hover:text-red-400 transition"
                  title="Remove vehicle"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>

            <div>
              <label className="text-xs text-slate-400">Brand</label>
              <select
                value={car.Brand}
                onChange={(e) => handleBrandChange(idx, e.target.value)}
                className={inputCls}
              >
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
              <label className="text-xs text-slate-400">Model</label>
              <select
                value={car.Car_Model}
                onChange={(e) => handleModelChange(idx, e.target.value)}
                className={inputCls}
              >
                {Object.keys(filters[car.Brand] || {})
                  .sort()
                  .map((m) => (
                    <option key={m} value={m} className="bg-slate-900">
                      {m}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400">Variant</label>
              <select
                value={car.Car_Variant}
                onChange={(e) => updateCar(idx, { Car_Variant: e.target.value })}
                className={inputCls}
              >
                {(filters[car.Brand]?.[car.Car_Model] || [])
                  .slice()
                  .sort()
                  .map((v) => (
                    <option key={v} value={v} className="bg-slate-900">
                      {v}
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Year</label>
                <input
                  type="number"
                  min={1995}
                  max={new Date().getFullYear()}
                  value={car.Year}
                  onChange={(e) => updateCar(idx, { Year: parseInt(e.target.value) || 2019 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">KM Driven</label>
                <input
                  type="number"
                  min={0}
                  value={car.KM_Driven}
                  onChange={(e) => updateCar(idx, { KM_Driven: parseInt(e.target.value) || 0 })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Fuel</label>
                <select
                  value={car.Fuel_Type}
                  onChange={(e) => updateCar(idx, { Fuel_Type: e.target.value })}
                  className={inputCls}
                >
                  {metadata.fuel_types.map((f) => (
                    <option key={f} value={f} className="bg-slate-900">
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400">Transmission</label>
                <select
                  value={car.Transmission_Type}
                  onChange={(e) => updateCar(idx, { Transmission_Type: e.target.value })}
                  className={inputCls}
                >
                  {metadata.transmissions.map((t) => (
                    <option key={t} value={t} className="bg-slate-900">
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Owners</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={car.Owner_Count}
                  onChange={(e) => updateCar(idx, { Owner_Count: parseInt(e.target.value) || 1 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">City</label>
                <select
                  value={car.City}
                  onChange={(e) => updateCar(idx, { City: e.target.value })}
                  className={inputCls}
                >
                  {metadata.cities.map((c) => (
                    <option key={c} value={c} className="bg-slate-900">
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
      </div>

      {results.length > 0 && (
        <div className="space-y-8">
          <div className={`grid grid-cols-1 ${results.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"} gap-6`}>
            {results.map((comp, idx) => {
              const yr5 = comp.depreciation_curve[comp.depreciation_curve.length - 1]?.predicted_price_lakhs;
              const dropPct =
                comp.prediction.predicted_price_lakhs > 0 && yr5 !== undefined
                  ? (((comp.prediction.predicted_price_lakhs - yr5) / comp.prediction.predicted_price_lakhs) * 100).toFixed(1)
                  : "0";
              return (
                <div
                  key={idx}
                  className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-6 border border-white/5 shadow-xl"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: COMPARE_COLORS[idx] }}>
                    Vehicle {idx + 1}
                  </p>
                  <h4 className="text-lg font-bold text-white mt-1 truncate">{comp.label}</h4>
                  <p className="text-4xl font-black text-white mt-4">
                    ₹{comp.prediction.predicted_price_lakhs}{" "}
                    <span className="text-lg font-normal text-slate-400">Lakh</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Fair Range: ₹{comp.prediction.range_low_lakhs}L – ₹{comp.prediction.range_high_lakhs}L
                  </p>
                  <div className="mt-4 pt-4 border-t border-slate-700/50 flex justify-between text-xs">
                    <span className="text-slate-400">5-Yr Retained Value</span>
                    <span className="text-slate-200 font-semibold">
                      ₹{yr5}L (-{dropPct}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-6">5-Year Depreciation Overlay</h3>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                  <XAxis dataKey="year_offset" tickFormatter={(v) => `+${v} Yrs`} stroke="#94a3b8" />
                  <YAxis tickFormatter={(v) => `₹${v}L`} stroke="#94a3b8" />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "12px",
                      color: "#f8fafc",
                    }}
                    formatter={(value: any) => [`₹${value} Lakh`]}
                    labelFormatter={(label) => `In ${label} Years`}
                  />
                  <Legend />
                  {results.map((comp, idx) => (
                    <Line
                      key={idx}
                      type="monotone"
                      dataKey={`car_${idx}`}
                      name={comp.label}
                      stroke={COMPARE_COLORS[idx]}
                      strokeWidth={3}
                      dot={{ r: 5 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
