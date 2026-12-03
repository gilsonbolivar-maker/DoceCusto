export type UnitType =
  | 'g'
  | 'kg'
  | 'ml'
  | 'L'
  | 'unidade'
  | 'colher_sopa'
  | 'colher_cha'
  | 'xicara';

export interface Ingredient {
  id: string;
  name: string;
  packagePrice: number; // Preço pago em R$
  packageQty: number; // Quantidade da embalagem
  packageUnit: UnitType;
  // Equivalências opcionais em gramas/ml para medidas caseiras e unidades
  gramsPerCup?: number; // 1 xícara em g (ou ml)
  gramsPerTablespoon?: number; // 1 colher de sopa em g (ou ml)
  gramsPerTeaspoon?: number; // 1 colher de chá em g (ou ml)
  gramsPerUnit?: number; // Peso médio de 1 unidade em g
  updatedAt: string; // ISO date string
}

export interface RecipeIngredientItem {
  id: string;
  ingredientId: string;
  quantity: number;
  unit: UnitType;
}

export interface PackagingItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number; // Preço unitário em R$
}

export type RecipeCategory = 'Doce' | 'Salgado';

export interface Recipe {
  id: string;
  name: string;
  category: RecipeCategory;
  yieldQty: number; // Quantidade de rendimento (ex: 12)
  yieldLabel: string; // Ex: 'fatias', 'unidades'
  finalWeightGrams: number; // Peso final em gramas para cálculo por kg
  prepTimeMinutes: number; // Tempo de preparo (para mão de obra)
  ovenTimeMinutes: number; // Tempo de forno/fogão (para gás/energia)
  profitMarginPercent: number; // Margem de lucro editável (ex: 100)
  ingredients: RecipeIngredientItem[];
  packaging: PackagingItem[];
  /** Tempo de uso dos aparelhos nesta receita. Ausente = dados antigos (usar cadastro geral). */
  applianceUsage?: ApplianceUsage[];
  notes?: string;
}

export type OvenType = 'gas' | 'electric';

export interface ApplianceItem {
  id: string;
  name: string;
  watts: number;
  /** Tempo sugerido (min) para receitas novas. O custo usa o tempo da receita. */
  minutes: number;
  enabled: boolean;
}

export interface ApplianceUsage {
  applianceId: string;
  minutes: number;
  enabled: boolean;
}

export type TransportMode = 'none' | 'fixed' | 'km';

export interface ExtraCostsConfig {
  ovenType: OvenType;
  // Forno a gás
  gasCylinderPrice: number; // Preço do botijão (R$)
  gasCylinderWeightKg: number; // Peso do botijão (13 kg)
  gasConsumptionKgPerHour: number; // Padrão 0.25 kg/h
  // Forno elétrico + energia geral
  electricOvenWatts: number;
  kwhPrice: number; // Preço do kWh (R$)
  // Outros aparelhos
  appliances: ApplianceItem[];
  // Deslocamento e frete
  transportMode: TransportMode;
  transportFixedCost: number; // Valor fixo por compra (R$)
  transportDistanceKm: number; // km rodados
  vehicleConsumptionKmPerLiter: number; // km/L
  fuelPricePerLiter: number; // R$/L
  shippingFee: number; // Frete/entrega (R$)
  divideTransportByRecipes: number; // Dividir entre quantas receitas (>= 1)
  // Mão de obra opcional
  laborEnabled: boolean;
  laborHourlyRate: number; // R$/hora
}

export interface AppData {
  version: number;
  ingredients: Ingredient[];
  recipes: Recipe[];
  extraCosts: ExtraCostsConfig;
}

export interface RecipeCostBreakdown {
  ingredientsCost: number;
  packagingCost: number;
  ovenCost: number;
  appliancesCost: number;
  energyAndGasCost: number;
  transportCost: number;
  laborCost: number;
  totalCost: number;
  costPerUnit: number;
  costPerKg: number;
  suggestedSaleTotal: number;
  suggestedSalePerUnit: number;
  suggestedSalePerKg: number;
  profitTotal: number;
  profitPerUnit: number;
  estimatedWeightGrams: number;
}
