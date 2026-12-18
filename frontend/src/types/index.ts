export type FilamentStatus = 'ACTIVE' | 'EMPTY';
export type ProductionShift = 'MORNING' | 'AFTERNOON' | 'NIGHT';
export type PaymentStatus = 'PENDING' | 'PAID';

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

export interface Supply {
  id: number;
  name: string;
  unitCost: string;
  stockQuantity: number;
  minStockAlert: number;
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
  isSliced: boolean;
  warning: string | null;
  source: 'slice_info' | 'gcode' | 'mixed' | 'project_only';
}

export interface ProductionOrder {
  id: number;
  productId: number;
  filamentId: number;
  platesPrinted: number;
  unitsProduced: number;
  totalWeightUsedGrams: string;
  failedUnits: number;
  shift: ProductionShift;
  totalCost: string;
  createdAt: string;
  productSku: string;
  productName: string;
  filamentLabel: string;
}

export interface PartnerStore {
  id: number;
  name: string;
  contactName: string;
  whatsappNumber: string;
  commissionPercentage: string;
  address: string;
  active: boolean;
  createdAt: string;
}

export interface StoreInventoryItem {
  id: number;
  storeId: number;
  productId: number;
  sku: string;
  productName: string;
  suggestedPrice: string;
  quantityInStore: number;
  centralStockQuantity: number;
  lastUpdatedAt: string;
}

export interface SettlementItem {
  productId: number;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface ConsignmentSettlement {
  id: number;
  storeId: number;
  storeName: string;
  itemsSoldJson: SettlementItem[];
  itemsRestockedJson: SettlementItem[];
  totalGrossValue: string;
  storeCommissionValue: string;
  netReceivableValue: string;
  paymentStatus: PaymentStatus;
  whatsappSent: boolean;
  whatsappMessagePreview?: string;
  createdAt: string;
}

export interface DashboardSummaryResponse {
  filaments: {
    activeSpools: number;
    totalAvailableGrams: number;
    avgCostPerKg: number;
  };
  supplies: {
    totalItems: number;
    lowStockCount: number;
    lowStockItems: Array<{
      id: number;
      name: string;
      stockQuantity: number;
      minStockAlert: number;
    }>;
  };
  catalog: {
    activeProducts: number;
    totalCentralUnits: number;
    estimatedCentralStockValue: number;
  };
  production: {
    totalOrders: number;
    totalUnitsProduced: number;
    totalFailedUnits: number;
    totalProductionCost: number;
  };
  consignment: {
    activeStores: number;
    totalUnitsInStores: number;
    pendingReceivables: number;
    paidReceivables: number;
  };
  recentProduction: Array<{
    id: number;
    shift: ProductionShift;
    unitsProduced: number;
    totalCost: string;
    createdAt: string;
    productName: string;
    productSku: string;
  }>;
  recentSettlements: Array<{
    id: number;
    netReceivableValue: string;
    paymentStatus: PaymentStatus;
    createdAt: string;
    storeName: string;
  }>;
  cached: boolean;
}

export * from './trends';
