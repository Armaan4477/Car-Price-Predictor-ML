"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  LineChart,
  Line,
} from "recharts";
import { Cpu, Award } from "lucide-react";

const CHART_COLORS = ["#06b6d4", "#8b5cf6", "#ec4899", "#10b981", "#f59e0b", "#3b82f6"];

interface InsightsTabProps {
  dashboardData: any;
  modelInsights: any;
}

export default function InsightsTab({ dashboardData, modelInsights }: InsightsTabProps) {
  const hasDash = dashboardData && dashboardData.avg_price_by_brand;
  const hasModel = modelInsights && modelInsights.feature_importance;

  return (
    <div className="space-y-10">
      {hasDash && (
        <>
          {/* Row 1: Brand Valuations & Fuel Share */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <span className="w-2 h-6 bg-cyan-500 rounded-full" /> Top Brand Valuations (Lakhs)
              </h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[...dashboardData.avg_price_by_brand]
                      .sort((a: any, b: any) => b.AveragePrice - a.AveragePrice)
                      .slice(0, 8)}
                    margin={{ top: 5, right: 5, bottom: 40, left: -20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                    <XAxis
                      dataKey="Brand"
                      angle={-45}
                      textAnchor="end"
                      height={60}
                      interval={0}
                      fontSize={12}
                      stroke="#94a3b8"
                      axisLine={false}
                      tickLine={false}
                      dy={12}
                    />
                    <YAxis stroke="#94a3b8" axisLine={false} tickLine={false} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "12px",
                        color: "#f8fafc",
                      }}
                      cursor={{ fill: "#334155", opacity: 0.4 }}
                      formatter={(val: any) => [`₹${Number(val).toFixed(2)} L`, "Avg Price"]}
                    />
                    <Bar dataKey="AveragePrice" radius={[6, 6, 0, 0]}>
                      {dashboardData.avg_price_by_brand.slice(0, 8).map((_: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <span className="w-2 h-6 bg-purple-500 rounded-full" /> Market Share by Fuel Type
              </h3>
              <div className="h-80 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dashboardData.fuel_type_dist}
                      cx="50%"
                      cy="50%"
                      innerRadius={80}
                      outerRadius={110}
                      paddingAngle={5}
                      dataKey="Count"
                      nameKey="Fuel_Type"
                      stroke="none"
                    >
                      {dashboardData.fuel_type_dist.map((_: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "12px",
                        color: "#f8fafc",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-4xl font-bold text-white">
                    {dashboardData.fuel_type_dist.reduce((acc: number, curr: any) => acc + curr.Count, 0)}
                  </span>
                  <span className="text-sm text-slate-400">Total Cars</span>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: Scatter Plot (KM vs Price) & City Average Prices */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {dashboardData.scatter_data && (
              <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl">
                <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                  <span className="w-2 h-6 bg-emerald-500 rounded-full" /> Mileage vs. Price Distribution
                </h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 15, bottom: 10, left: -10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis
                        type="number"
                        dataKey="KM_Driven"
                        name="KM Driven"
                        tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                        stroke="#94a3b8"
                      />
                      <YAxis type="number" dataKey="Price" name="Price" unit="L" stroke="#94a3b8" />
                      <RechartsTooltip
                        cursor={{ strokeDasharray: "3 3" }}
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "12px",
                          color: "#f8fafc",
                        }}
                        formatter={(value: any, name: any) =>
                          name === "KM Driven"
                            ? [`${Number(value).toLocaleString("en-IN")} km`, name]
                            : [`₹${value} L`, name]
                        }
                      />
                      <Scatter data={dashboardData.scatter_data} fill="#10b981" fillOpacity={0.7} />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {dashboardData.avg_price_by_city && (
              <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl">
                <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                  <span className="w-2 h-6 bg-amber-500 rounded-full" /> Top Cities by Avg Valuation
                </h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={dashboardData.avg_price_by_city}
                      margin={{ top: 5, right: 5, bottom: 45, left: -20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                      <XAxis
                        dataKey="City"
                        angle={-40}
                        textAnchor="end"
                        height={65}
                        interval={0}
                        fontSize={12}
                        stroke="#94a3b8"
                      />
                      <YAxis stroke="#94a3b8" />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "12px",
                          color: "#f8fafc",
                        }}
                        formatter={(val: any) => [`₹${Number(val).toFixed(2)} L`, "Avg Price"]}
                      />
                      <Bar dataKey="AveragePrice" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>

          {/* Row 3: Price by Manufacturing Year & Transmission Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {dashboardData.price_by_year && (
              <div className="lg:col-span-2 bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl">
                <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                  <span className="w-2 h-6 bg-pink-500 rounded-full" /> Average Resale Value by Mfg Year
                </h3>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dashboardData.price_by_year} margin={{ top: 5, right: 20, bottom: 5, left: -10 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                      <XAxis dataKey="Year" stroke="#94a3b8" />
                      <YAxis tickFormatter={(v) => `₹${v}L`} stroke="#94a3b8" />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "12px",
                          color: "#f8fafc",
                        }}
                        formatter={(val: any) => [`₹${val} L`, "Avg Price"]}
                      />
                      <Line type="monotone" dataKey="AveragePrice" stroke="#ec4899" strokeWidth={3} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {dashboardData.transmission_dist && (
              <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                    <span className="w-2 h-6 bg-blue-500 rounded-full" /> Transmission Split
                  </h3>
                  <div className="space-y-4">
                    {dashboardData.transmission_dist.map((t: any) => (
                      <div key={t.Transmission_Type} className="bg-slate-900/60 rounded-2xl p-4 border border-white/5">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-white">{t.Transmission_Type}</span>
                          <span className="text-xs text-slate-400">{t.Count} vehicles</span>
                        </div>
                        <p className="text-2xl font-bold text-cyan-400 mt-2">₹{t.AveragePrice} Lakh</p>
                        <p className="text-xs text-slate-500">Average market resale price</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Model Performance & Feature Importance Section */}
      {hasModel && (
        <div className="space-y-8 pt-4 border-t border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Cpu className="h-6 w-6 text-purple-400" />
                ML Model Performance & Explainability
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Random Forest Regressor evaluation metrics, feature weights, and tuning benchmarks.
              </p>
            </div>
          </div>

          {modelInsights.metrics && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-800/40 rounded-2xl p-5 border border-white/5">
                <p className="text-xs text-slate-400 uppercase">R² Score</p>
                <p className="text-3xl font-black text-cyan-400 mt-1">
                  {(modelInsights.metrics.r2 * 100).toFixed(1)}%
                </p>
              </div>
              <div className="bg-slate-800/40 rounded-2xl p-5 border border-white/5">
                <p className="text-xs text-slate-400 uppercase">Mean Abs Error (MAE)</p>
                <p className="text-3xl font-black text-white mt-1">₹{modelInsights.metrics.mae}L</p>
              </div>
              <div className="bg-slate-800/40 rounded-2xl p-5 border border-white/5">
                <p className="text-xs text-slate-400 uppercase">RMSE</p>
                <p className="text-3xl font-black text-purple-400 mt-1">₹{modelInsights.metrics.rmse}L</p>
              </div>
              <div className="bg-slate-800/40 rounded-2xl p-5 border border-white/5">
                <p className="text-xs text-slate-400 uppercase">Test Vehicles</p>
                <p className="text-3xl font-black text-emerald-400 mt-1">
                  {modelInsights.metrics.total_test_samples?.toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Feature Importance */}
            <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl">
              <h3 className="text-xl font-bold text-white mb-6">Top Feature Importances</h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={modelInsights.feature_importance.slice(0, 10).map((f: any) => ({
                      ...f,
                      ImportancePct: Number((f.Importance * 100).toFixed(2)),
                    }))}
                    margin={{ top: 5, right: 20, bottom: 5, left: 40 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#334155" />
                    <XAxis type="number" unit="%" stroke="#94a3b8" />
                    <YAxis type="category" dataKey="Feature" width={130} fontSize={11} stroke="#94a3b8" />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "12px",
                        color: "#f8fafc",
                      }}
                      formatter={(val: any) => [`${val}%`, "Weight"]}
                    />
                    <Bar dataKey="ImportancePct" fill="#8b5cf6" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Actual vs Predicted */}
            <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl">
              <h3 className="text-xl font-bold text-white mb-6">Actual vs. Predicted Price (Lakhs)</h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 15, bottom: 10, left: -10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis type="number" dataKey="Actual_Price_Lakhs" name="Actual" unit="L" stroke="#94a3b8" />
                    <YAxis type="number" dataKey="Predicted_Price_Lakhs" name="Predicted" unit="L" stroke="#94a3b8" />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "12px",
                        color: "#f8fafc",
                      }}
                      formatter={(v: any, n: any) => [`₹${v}L`, n]}
                    />
                    <Scatter data={modelInsights.actual_vs_predicted} fill="#22d3ee" fillOpacity={0.75} />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Tuning Results Table */}
          {modelInsights.tuning_results?.length > 0 && (
            <div className="bg-slate-800/40 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl overflow-x-auto">
              <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-400" /> Hyperparameter Tuning Benchmarks
              </h3>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-400 text-xs uppercase">
                    {Object.keys(modelInsights.tuning_results[0]).map((col) => (
                      <th key={col} className="py-3 pr-4">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-200">
                  {modelInsights.tuning_results.map((row: any, i: number) => (
                    <tr key={i} className="hover:bg-slate-800/50">
                      {Object.values(row).map((val: any, j: number) => (
                        <td key={j} className="py-3 pr-4">
                          {typeof val === "number" ? val.toFixed(4) : String(val)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
