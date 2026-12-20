"use client";

import { useState } from "react";
import { FileSpreadsheet, Upload, Download, Loader2, Play } from "lucide-react";

const SAMPLE_CSV = `Year,Car_Model,Car_Variant,KM_Driven,Fuel_Type,Transmission_Type,Owner_Count,City
2019,Honda City,VX,45000,Petrol,Manual,1,Mumbai
2021,Hyundai Creta,SX 1.5 PETROL,32000,Petrol,Automatic,1,New Delhi
2018,Maruti Swift,VXI,58000,Petrol,Manual,2,Pune
2020,Tata NEXON,XZ PLUS DIESEL,41000,Diesel,Manual,1,Bengaluru`;

export default function BatchPredictTab() {
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<any[]>([]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === "string") {
        setCsvText(ev.target.result);
      }
    };
    reader.readAsText(file);
  };

  const handleRunBatch = async () => {
    setIsLoading(true);
    setError(null);
    setResults([]);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/predict-batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv_text: csvText }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Batch prediction failed.");
      }
      const data = await res.json();
      setResults(data.results || []);
    } catch (err: any) {
      setError(err.message || "Batch prediction error.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadCsv = () => {
    if (results.length === 0) return;
    const headers = Object.keys(results[0]);
    const lines = [
      headers.join(","),
      ...results.map((row) =>
        headers
          .map((h) => {
            const val = String(row[h] ?? "");
            return val.includes(",") ? `"${val}"` : val;
          })
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "autopredict_batch_valuations.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white/5 shadow-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="h-6 w-6 text-cyan-400" />
              Batch CSV Valuation
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Upload or paste a CSV of up to 500 vehicles for bulk price & confidence-range estimation.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 flex items-center gap-2 transition">
              <Upload className="h-4 w-4 text-cyan-400" />
              Upload CSV
              <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="hidden" />
            </label>
            <button
              type="button"
              onClick={() => setCsvText(SAMPLE_CSV)}
              className="px-4 py-2.5 rounded-xl bg-slate-800/70 hover:bg-slate-700 text-slate-300 text-sm font-medium border border-slate-700 transition"
            >
              Load Sample
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-2">
            Required columns: <code className="text-cyan-400">Year, Car_Model, Car_Variant, KM_Driven, Fuel_Type, Transmission_Type, Owner_Count, City</code>
          </label>
          <textarea
            rows={7}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-2xl bg-slate-900/70 border border-slate-700/60 text-slate-100 p-4 font-mono text-xs outline-none focus:ring-2 focus:ring-cyan-500/40"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleRunBatch}
            disabled={isLoading || !csvText.trim()}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-sm flex items-center gap-2 transition disabled:opacity-60"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Run Batch Prediction
          </button>

          {results.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="px-5 py-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 font-semibold text-sm flex items-center gap-2 transition"
            >
              <Download className="h-4 w-4" />
              Download Results CSV ({results.length} rows)
            </button>
          )}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-900/30 border border-red-500/30 text-red-200 text-sm">
            {error}
          </div>
        )}
      </div>

      {results.length > 0 && (
        <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-white/5 shadow-2xl overflow-x-auto">
          <h3 className="text-lg font-bold text-white mb-4">Batch Valuation Results</h3>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-700/70 text-slate-400 text-xs uppercase">
                <th className="py-3 pr-4">Year</th>
                <th className="py-3 pr-4">Model</th>
                <th className="py-3 pr-4">Variant</th>
                <th className="py-3 pr-4">KM</th>
                <th className="py-3 pr-4">City</th>
                <th className="py-3 pr-4 text-right">Predicted</th>
                <th className="py-3 text-right">Fair Range</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {results.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-800/40">
                  <td className="py-3 pr-4">{row.Year}</td>
                  <td className="py-3 pr-4 font-semibold text-white">{row.Car_Model}</td>
                  <td className="py-3 pr-4 text-slate-400">{row.Car_Variant}</td>
                  <td className="py-3 pr-4">{Number(row.KM_Driven).toLocaleString("en-IN")}</td>
                  <td className="py-3 pr-4">{row.City}</td>
                  <td className="py-3 pr-4 text-right font-bold text-cyan-400">
                    ₹{row.Predicted_Price_Lakhs}L
                  </td>
                  <td className="py-3 text-right text-xs text-slate-400">
                    ₹{row.Range_Low_Lakhs}L – ₹{row.Range_High_Lakhs}L
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
