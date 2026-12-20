export interface CarFormData {
  Brand: string;
  Car_Model: string;
  Car_Variant: string;
  Year: number;
  KM_Driven: number;
  Fuel_Type: string;
  Transmission_Type: string;
  Owner_Count: number;
  City: string;
  asking_price_lakhs?: number | "";
}

export interface DealEvaluation {
  asking_price_lakhs: number;
  diff_lakhs: number;
  diff_percent: number;
  verdict: "Great Deal" | "Fair Price" | "Slightly High" | "Overpriced";
}

export interface ComparableListing {
  Year: number;
  Car_Model: string;
  Car_Variant: string;
  KM_Driven: number;
  Fuel_Type: string;
  Transmission_Type: string;
  Owner_Count: number;
  City: string;
  Actual_Price_Lakhs: number;
  Predicted_Price_Lakhs: number;
}

export interface WhatIfData {
  cities: { city: string; predicted_price_lakhs: number }[];
  transmissions: { transmission: string; predicted_price_lakhs: number }[];
  mileage: { km_driven: number; predicted_price_lakhs: number }[];
}

export interface PredictionResult {
  predicted_price_lakhs: number;
  predicted_price_inr: number;
  range_low_lakhs: number;
  range_high_lakhs: number;
  confidence_std_lakhs: number;
  currency: string;
  deal_evaluation?: DealEvaluation;
  comparables?: ComparableListing[];
  what_if?: WhatIfData;
}

export interface DepreciationPoint {
  year_offset: number;
  simulated_mfg_year: number;
  simulated_km: number;
  predicted_price_lakhs: number;
  range_low_lakhs?: number;
  range_high_lakhs?: number;
}

export interface SavedValuation {
  id: string;
  timestamp: string;
  car: CarFormData;
  predicted_price_lakhs: number;
  range_low_lakhs: number;
  range_high_lakhs: number;
}

export type FilterHierarchy = Record<string, Record<string, string[]>>;

export interface MetadataInfo {
  cities: string[];
  fuel_types: string[];
  transmissions: string[];
  year_min: number;
  year_max: number;
}
