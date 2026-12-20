"use client";

import { useState } from "react";
import { Search, Loader2, ArrowUpRight, MapPin, Gauge, Fuel, Settings2 } from "lucide-react";
import type { CarFormData, MetadataInfo } from "@/types/car";

interface BudgetFinderTabProps {
  metadata: MetadataInfo;
  onSelectCar: (car: CarFormData) => void;
}

export default function BudgetFinderTab({ metadata, onSelectCar }: BudgetFinderTabProps) {
  const [minPrice, setMinPrice] = useState(3);
  const [maxPrice, setMaxPrice] = useState(8);
  const [fuelType, setFuelType] = useState("");
  const [transmission, setTransmission] = useState("");
  const [city, setCity] = useState("");
  const [minYear, setMinYear] = useState(2016);
  const [maxKm, setMaxKm] = useState(80000);

  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [totalMatches, setTotalMatches] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          min_price_lakhs: minPrice,
          max_price_lakhs: maxPrice,
          fuel_type: fuelType || null,
          transmission_type: transmission || null,
          city: city || null,
          min_year: minYear || null,
          max_km: maxKm || null,
          limit: 12,
        }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Search failed.");
      }
      const data = await res.json();
      setResults(data.recommendations || []);
      setTotalMatches(data.total_matches ?? 0);
    } catch (err: any) {
      setError(err.message || "Failed to search cars.");
    } finally {
      setIsLoading(false);
    }
  };

  const inputCls =
    "mt-1 block w-full rounded-xl bg-slate-900/60 border border-slate-700/60 text-slate-100 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-500/40";

  return (
    <div className="space-y-8">
      <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white/5 shadow-2xl">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Search className="h-6 w-6 text-cyan-400" />
            Budget-Based Car Finder
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Discover top used cars from market records that fit your budget and preferences.
          </p>
        </div>

        <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="text-xs text-slate-400">Min Budget (Lakhs)</label>
            <input
              type="number"
              step="0.5"
              min={0}
              value={minPrice}
              onChange={(e) => setMinPrice(parseFloat(e.target.value) || 0)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Max Budget (Lakhs)</label>
            <input
              type="number"
              step="0.5"
              min={0.5}
              value={maxPrice}
              onChange={(e) => setMaxPrice(parseFloat(e.target.value) || 10)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Fuel Type</label>
            <select value={fuelType} onChange={(e) => setFuelType(e.target.value)} className={inputCls}>
              <option value="" className="bg-slate-900">Any Fuel</option>
              {metadata.fuel_types.map((f) => (
                <option key={f} value={f} className="bg-slate-900">{f}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Transmission</label>
            <select value={transmission} onChange={(e) => setTransmission(e.target.value)} className={inputCls}>
              <option value="" className="bg-slate-900">Any Transmission</option>
              {metadata.transmissions.map((t) => (
                <option key={t} value={t} className="bg-slate-900">{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">City</label>
            <select value={city} onChange={(e) => setCity(e.target.value)} className={inputCls}>
              <option value="" className="bg-slate-900">All Cities</option>
              {metadata.cities.map((c) => (
                <option key={c} value={c} className="bg-slate-900">{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Min Mfg Year</label>
            <input
              type="number"
              min={2000}
              max={new Date().getFullYear()}
              value={minYear}
              onChange={(e) => setMinYear(parseInt(e.target.value) || 2010)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Max KM Driven</label>
            <input
              type="number"
              step={5000}
              min={0}
              value={maxKm}
              onChange={(e) => setMaxKm(parseInt(e.target.value) || 100000)}
              className={inputCls}
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Find Cars
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-900/30 border border-red-500/30 text-red-200 text-sm">
            {error}
          </div>
        )}
      </div>

      {totalMatches !== null && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm text-slate-400 px-1">
            <span>
              Showing <strong className="text-white">{results.length}</strong> of{" "}
              <strong className="text-cyan-400">{totalMatches}</strong> matching vehicles
            </span>
          </div>

          {results.length === 0 ? (
            <div className="bg-slate-800/30 rounded-3xl p-12 text-center border border-slate-700/50 border-dashed text-slate-400">
              No vehicles matched your criteria. Try widening your budget or clearing the city filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-6 border border-white/5 shadow-xl flex flex-col justify-between hover:border-cyan-500/30 transition"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold text-cyan-400">{item.Year}</span>
                        <h3 className="text-lg font-bold text-white leading-tight">{item.Car_Model}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{item.Car_Variant}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xl font-black text-white">₹{item.Actual_Price_Lakhs}L</p>
                        <p className="text-[11px] text-slate-400">AI Est: ₹{item.Predicted_Price_Lakhs}L</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-4 text-xs text-slate-300">
                      <div className="flex items-center gap-1.5 bg-slate-900/50 px-2.5 py-1.5 rounded-lg">
                        <Gauge className="h-3.5 w-3.5 text-cyan-400" />
                        {Number(item.KM_Driven).toLocaleString("en-IN")} km
                      </div>
                      <div className="flex items-center gap-1.5 bg-slate-900/50 px-2.5 py-1.5 rounded-lg">
                        <Fuel className="h-3.5 w-3.5 text-purple-400" />
                        {item.Fuel_Type}
                      </div>
                      <div className="flex items-center gap-1.5 bg-slate-900/50 px-2.5 py-1.5 rounded-lg">
                        <Settings2 className="h-3.5 w-3.5 text-emerald-400" />
                        {item.Transmission_Type}
                      </div>
                      <div className="flex items-center gap-1.5 bg-slate-900/50 px-2.5 py-1.5 rounded-lg">
                        <MapPin className="h-3.5 w-3.5 text-amber-400" />
                        {item.City}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onSelectCar({
                        Brand: item.Brand || item.Car_Model.split(" ")[0],
                        Car_Model: item.Car_Model,
                        Car_Variant: item.Car_Variant,
                        Year: item.Year,
                        KM_Driven: item.KM_Driven,
                        Fuel_Type: item.Fuel_Type,
                        Transmission_Type: item.Transmission_Type,
                        Owner_Count: item.Owner_Count || 1,
                        City: item.City,
                      })
                    }
                    className="mt-5 w-full py-2.5 rounded-xl bg-slate-900/70 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/20 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    Inspect in Valuation Engine <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
