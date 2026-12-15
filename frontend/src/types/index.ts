export type FilamentStatus = 'ACTIVE' | 'EMPTY';

export interface Filament {
  id: number;
  brand: string;
  material: string;
  color: string;
  initialWeightGrams: string;
  currentWeightGrams: string;
  pricePaid: string;
  costPerGram: string;
  status: FilamentStatus;
  createdAt: string;
}

export interface ProductSupplyItem {
  id: number;
  supplyId: number;
  name: string;
  unitCost: string;
  quantityPerUnit: string;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  description: string | null;
  defaultMaterial: string;
  weightPerUnitGrams: string;
  printTimeSeconds: number;
  unitsPerPlate: number;
  platePreviewUrl: string | null;
  laborAndEnergyCost: string;
  suggestedPrice: string;
  centralStockQuantity: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  supplies: ProductSupplyItem[];
  estimatedSuppliesCost: number;
}

export interface ParsedThreeMfPreview {
  platePreviewUrl: string | null;
  totalWeightGrams: number;
  weightPerUnitGrams: number;
  printTimeSeconds: number;
  printTimePerUnitSeconds: number;
  unitsPerPlate: number;
  material: string;
  estimatedFilamentCostPerPlate: number | null;
  estimatedFilamentCostPerUnit: number | null;
  source: 'slice_info' | 'gcode' | 'mixed';
}
