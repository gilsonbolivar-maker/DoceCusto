import {
  ApplianceUsage,
  ExtraCostsConfig,
  Ingredient,
  Recipe,
  RecipeCostBreakdown,
  RecipeIngredientItem,
  UnitType,
} from '../types';

export const UNIT_LABELS: Record<UnitType, string> = {
  g: 'g (gramas)',
  kg: 'kg (quilos)',
  ml: 'ml (mililitros)',
  L: 'L (litros)',
  unidade: 'unidade(s)',
  colher_sopa: 'colher de sopa',
  colher_cha: 'colher de chá',
  xicara: 'xícara',
};

export const UNIT_SHORT: Record<UnitType, string> = {
  g: 'g',
  kg: 'kg',
  ml: 'ml',
  L: 'L',
  unidade: 'un',
  colher_sopa: 'colher (sopa)',
  colher_cha: 'colher (chá)',
  xicara: 'xícara',
};

// Defaults padrão caso usuário ainda não tenha personalizado o peso da medida
export const DEFAULT_HOUSEHOLD_GRAMS = {
  xicara: 120,
  colher_sopa: 15,
  colher_cha: 5,
  unidade: 50,
};

export function formatBRL(value: number, decimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatNumberBR(value: number, decimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatDateBR(isoDate: string): string {
  if (!isoDate) return '—';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

/**
 * Converte uma quantidade + unidade para a unidade-base equivalente em gramas/ml ou unidades.
 * Retorna { kind: 'mass' | 'volume' | 'unit', amount: number }
 */
export function convertToBaseMeasure(
  quantity: number,
  unit: UnitType,
  ingredient?: Pick<
    Ingredient,
    'packageUnit' | 'gramsPerCup' | 'gramsPerTablespoon' | 'gramsPerTeaspoon' | 'gramsPerUnit'
  >
): { baseUnit: 'g' | 'ml' | 'unidade'; amount: number } {
  const q = Number.isFinite(quantity) ? quantity : 0;
  const isLiquidPackage = ingredient?.packageUnit === 'ml' || ingredient?.packageUnit === 'L';

  switch (unit) {
    case 'g':
      return { baseUnit: 'g', amount: q };
    case 'kg':
      return { baseUnit: 'g', amount: q * 1000 };
    case 'ml':
      return { baseUnit: 'ml', amount: q };
    case 'L':
      return { baseUnit: 'ml', amount: q * 1000 };
    case 'unidade': {
      // Se a embalagem é em g/kg e o usuário cadastrou gramsPerUnit, converte para g
      if (
        ingredient &&
        (ingredient.packageUnit === 'g' || ingredient.packageUnit === 'kg') &&
        ingredient.gramsPerUnit &&
        ingredient.gramsPerUnit > 0
      ) {
        return { baseUnit: 'g', amount: q * ingredient.gramsPerUnit };
      }
      return { baseUnit: 'unidade', amount: q };
    }
    case 'xicara': {
      const factor =
        ingredient?.gramsPerCup && ingredient.gramsPerCup > 0
          ? ingredient.gramsPerCup
          : isLiquidPackage
            ? 240
            : DEFAULT_HOUSEHOLD_GRAMS.xicara;
      return { baseUnit: isLiquidPackage ? 'ml' : 'g', amount: q * factor };
    }
    case 'colher_sopa': {
      const factor =
        ingredient?.gramsPerTablespoon && ingredient.gramsPerTablespoon > 0
          ? ingredient.gramsPerTablespoon
          : isLiquidPackage
            ? 15
            : DEFAULT_HOUSEHOLD_GRAMS.colher_sopa;
      return { baseUnit: isLiquidPackage ? 'ml' : 'g', amount: q * factor };
    }
    case 'colher_cha': {
      const factor =
        ingredient?.gramsPerTeaspoon && ingredient.gramsPerTeaspoon > 0
          ? ingredient.gramsPerTeaspoon
          : isLiquidPackage
            ? 5
            : DEFAULT_HOUSEHOLD_GRAMS.colher_cha;
      return { baseUnit: isLiquidPackage ? 'ml' : 'g', amount: q * factor };
    }
  }
}

/**
 * Calcula o custo unitário base (por 1 g, 1 ml, ou 1 unidade) de um ingrediente.
 */
export function getIngredientBaseUnitCost(ingredient: Ingredient): {
  baseUnit: 'g' | 'ml' | 'unidade';
  costPerBaseUnit: number;
  totalBaseQty: number;
} {
  const pkgBase = convertToBaseMeasure(
    ingredient.packageQty,
    ingredient.packageUnit,
    ingredient
  );
  if (pkgBase.amount <= 0) {
    return { baseUnit: pkgBase.baseUnit, costPerBaseUnit: 0, totalBaseQty: 0 };
  }
  return {
    baseUnit: pkgBase.baseUnit,
    costPerBaseUnit: ingredient.packagePrice / pkgBase.amount,
    totalBaseQty: pkgBase.amount,
  };
}

/**
 * Calcula o custo de um item de ingrediente dentro de uma receita.
 */
export function calculateRecipeItemCost(
  item: RecipeIngredientItem,
  ingredient: Ingredient | undefined
): { cost: number; weightGrams: number; compatible: boolean } {
  if (!ingredient || item.quantity <= 0 || ingredient.packageQty <= 0) {
    return { cost: 0, weightGrams: 0, compatible: true };
  }

  const pkgBase = getIngredientBaseUnitCost(ingredient);
  const usedBase = convertToBaseMeasure(item.quantity, item.unit, ingredient);

  // Caso especial: embalagem foi cadastrada em 'unidade' (ex: ovos, lata),
  // mas na receita está sendo usada em gramas ou colheres e há gramsPerUnit
  if (
    pkgBase.baseUnit === 'unidade' &&
    usedBase.baseUnit !== 'unidade' &&
    ingredient.gramsPerUnit &&
    ingredient.gramsPerUnit > 0
  ) {
    const equivalentUnits = usedBase.amount / ingredient.gramsPerUnit;
    return {
      cost: equivalentUnits * pkgBase.costPerBaseUnit,
      weightGrams: usedBase.amount,
      compatible: true,
    };
  }

  // Caso compatível direto (g<->g, ml<->ml, unidade<->unidade)
  if (pkgBase.baseUnit === usedBase.baseUnit) {
    const weightGrams =
      usedBase.baseUnit === 'unidade'
        ? item.quantity * (ingredient.gramsPerUnit || DEFAULT_HOUSEHOLD_GRAMS.unidade)
        : usedBase.amount;
    return {
      cost: usedBase.amount * pkgBase.costPerBaseUnit,
      weightGrams,
      compatible: true,
    };
  }

  // Conversão aproximada g <-> ml (densidade 1:1 para líquidos/cremes quando usuário mistura g e ml)
  if (
    (pkgBase.baseUnit === 'g' && usedBase.baseUnit === 'ml') ||
    (pkgBase.baseUnit === 'ml' && usedBase.baseUnit === 'g')
  ) {
    return {
      cost: usedBase.amount * pkgBase.costPerBaseUnit,
      weightGrams: usedBase.amount,
      compatible: true,
    };
  }

  return { cost: 0, weightGrams: 0, compatible: false };
}

export function getCompatibleUnitsForIngredient(ingredient?: Ingredient): UnitType[] {
  if (!ingredient) {
    return ['g', 'kg', 'ml', 'L', 'unidade', 'colher_sopa', 'colher_cha', 'xicara'];
  }
  if (ingredient.packageUnit === 'unidade') {
    if (ingredient.gramsPerUnit && ingredient.gramsPerUnit > 0) {
      return ['unidade', 'g', 'kg', 'colher_sopa', 'colher_cha', 'xicara'];
    }
    return ['unidade'];
  }
  if (ingredient.packageUnit === 'ml' || ingredient.packageUnit === 'L') {
    return ['ml', 'L', 'xicara', 'colher_sopa', 'colher_cha', 'g'];
  }
  return ['g', 'kg', 'xicara', 'colher_sopa', 'colher_cha', 'ml'];
}

/**
 * Resolve o tempo de cada aparelho nesta receita.
 * Se a receita ainda não tem `applianceUsage` (dados antigos no localStorage),
 * usa minutos e ligado/desligado do cadastro geral.
 * Aparelhos novos, ainda não listados na receita, entram desligados com 0 min.
 */
export function getResolvedApplianceUsage(
  recipe: Pick<Recipe, 'applianceUsage'>,
  extra: ExtraCostsConfig
): ApplianceUsage[] {
  const saved = recipe.applianceUsage;
  return (extra.appliances || []).map((app) => {
    if (Array.isArray(saved)) {
      const found = saved.find((u) => u.applianceId === app.id);
      return found
        ? {
            applianceId: app.id,
            minutes: Math.max(0, found.minutes || 0),
            enabled: !!found.enabled,
          }
        : { applianceId: app.id, minutes: 0, enabled: false };
    }
    return {
      applianceId: app.id,
      minutes: Math.max(0, app.minutes || 0),
      enabled: !!app.enabled,
    };
  });
}

export function calculateAppliancesCost(
  recipe: Pick<Recipe, 'applianceUsage'>,
  extra: ExtraCostsConfig
): number {
  const usage = getResolvedApplianceUsage(recipe, extra);
  const kwh = Math.max(0, extra.kwhPrice);
  const byId = new Map((extra.appliances || []).map((a) => [a.id, a]));
  return usage.reduce((sum, u) => {
    if (!u.enabled || u.minutes <= 0) return sum;
    const app = byId.get(u.applianceId);
    if (!app || app.watts <= 0) return sum;
    return sum + (app.watts / 1000) * (u.minutes / 60) * kwh;
  }, 0);
}

export function defaultApplianceUsageForNewRecipe(
  extra: ExtraCostsConfig
): ApplianceUsage[] {
  return (extra.appliances || []).map((app) => ({
    applianceId: app.id,
    minutes: Math.max(0, app.minutes || 0),
    enabled: !!app.enabled && (app.minutes || 0) > 0,
  }));
}

export function calculateExtraRates(extra: ExtraCostsConfig) {
  // Custo do forno por hora
  let ovenHourlyCost = 0;
  if (extra.ovenType === 'gas') {
    const gasPricePerKg =
      extra.gasCylinderWeightKg > 0 ? extra.gasCylinderPrice / extra.gasCylinderWeightKg : 0;
    ovenHourlyCost = gasPricePerKg * Math.max(0, extra.gasConsumptionKgPerHour);
  } else {
    ovenHourlyCost = (Math.max(0, extra.electricOvenWatts) / 1000) * Math.max(0, extra.kwhPrice);
  }

  // Deslocamento + frete: "Sem desloc." não soma frete nem viagem
  let totalTransportAndShipping = 0;
  if (extra.transportMode === 'fixed') {
    totalTransportAndShipping =
      Math.max(0, extra.transportFixedCost) + Math.max(0, extra.shippingFee);
  } else if (extra.transportMode === 'km') {
    const liters =
      extra.vehicleConsumptionKmPerLiter > 0
        ? Math.max(0, extra.transportDistanceKm) / extra.vehicleConsumptionKmPerLiter
        : 0;
    totalTransportAndShipping =
      liters * Math.max(0, extra.fuelPricePerLiter) + Math.max(0, extra.shippingFee);
  }
  const divisor = Math.max(1, Math.round(extra.divideTransportByRecipes || 1));
  const transportCostPerRecipe =
    extra.transportMode === 'none' ? 0 : totalTransportAndShipping / divisor;

  return {
    ovenHourlyCost,
    totalTransportAndShipping,
    transportCostPerRecipe,
  };
}

export function calculateRecipeCostBreakdown(
  recipe: Recipe,
  ingredients: Ingredient[],
  extraCosts: ExtraCostsConfig
): RecipeCostBreakdown {
  const ingMap = new Map(ingredients.map((i) => [i.id, i]));

  let ingredientsCost = 0;
  let estimatedWeightGrams = 0;

  for (const item of recipe.ingredients) {
    const ing = ingMap.get(item.ingredientId);
    const res = calculateRecipeItemCost(item, ing);
    ingredientsCost += res.cost;
    estimatedWeightGrams += res.weightGrams;
  }

  const packagingCost = recipe.packaging.reduce(
    (sum, p) => sum + Math.max(0, p.quantity) * Math.max(0, p.unitPrice),
    0
  );

  const rates = calculateExtraRates(extraCosts);
  const ovenCost = (Math.max(0, recipe.ovenTimeMinutes) / 60) * rates.ovenHourlyCost;
  const appliancesCost = calculateAppliancesCost(recipe, extraCosts);
  const energyAndGasCost = ovenCost + appliancesCost;
  const transportCost = rates.transportCostPerRecipe;

  const laborCost = extraCosts.laborEnabled
    ? (Math.max(0, recipe.prepTimeMinutes) / 60) * Math.max(0, extraCosts.laborHourlyRate)
    : 0;

  const totalCost =
    ingredientsCost + packagingCost + energyAndGasCost + transportCost + laborCost;

  const safeYield = recipe.yieldQty > 0 ? recipe.yieldQty : 1;
  const effectiveWeightGrams =
    recipe.finalWeightGrams > 0 ? recipe.finalWeightGrams : Math.max(1, estimatedWeightGrams);

  const costPerUnit = totalCost / safeYield;
  const costPerKg = totalCost / (effectiveWeightGrams / 1000);

  const margin = Math.max(0, recipe.profitMarginPercent || 0) / 100;
  const suggestedSaleTotal = totalCost * (1 + margin);
  const suggestedSalePerUnit = costPerUnit * (1 + margin);
  const suggestedSalePerKg = costPerKg * (1 + margin);

  const profitTotal = suggestedSaleTotal - totalCost;
  const profitPerUnit = suggestedSalePerUnit - costPerUnit;

  return {
    ingredientsCost,
    packagingCost,
    ovenCost,
    appliancesCost,
    energyAndGasCost,
    transportCost,
    laborCost,
    totalCost,
    costPerUnit,
    costPerKg,
    suggestedSaleTotal,
    suggestedSalePerUnit,
    suggestedSalePerKg,
    profitTotal,
    profitPerUnit,
    estimatedWeightGrams: effectiveWeightGrams,
  };
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
