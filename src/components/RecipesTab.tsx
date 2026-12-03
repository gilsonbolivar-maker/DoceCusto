import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Edit2,
  Package,
  Plus,
  Search,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import {
  ApplianceUsage,
  ExtraCostsConfig,
  Ingredient,
  PackagingItem,
  Recipe,
  RecipeCategory,
  RecipeIngredientItem,
  UnitType,
} from '../types';
import {
  DEFAULT_HOUSEHOLD_GRAMS,
  UNIT_SHORT,
  calculateRecipeCostBreakdown,
  calculateRecipeItemCost,
  createId,
  defaultApplianceUsageForNewRecipe,
  formatBRL,
  formatNumberBR,
  getCompatibleUnitsForIngredient,
  getResolvedApplianceUsage,
} from '../utils/calculations';

interface RecipesTabProps {
  recipes: Recipe[];
  ingredients: Ingredient[];
  extraCosts: ExtraCostsConfig;
  onAddRecipe: (recipe: Recipe) => void;
  onUpdateRecipe: (recipe: Recipe) => void;
  onDuplicateRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (id: string) => void;
  onOpenResult: (recipeId: string) => void;
}

function parseDecimal(val: string): number {
  const num = Number(val.replace(',', '.').trim());
  return Number.isFinite(num) ? num : NaN;
}

export const RecipesTab: React.FC<RecipesTabProps> = ({
  recipes,
  ingredients,
  extraCosts,
  onAddRecipe,
  onUpdateRecipe,
  onDuplicateRecipe,
  onDeleteRecipe,
  onOpenResult,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | RecipeCategory>('Todas');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Editor form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<RecipeCategory>('Doce');
  const [yieldQty, setYieldQty] = useState('12');
  const [yieldLabel, setYieldLabel] = useState('unidades');
  const [finalWeightGrams, setFinalWeightGrams] = useState('1000');
  const [prepTimeMinutes, setPrepTimeMinutes] = useState('30');
  const [ovenTimeMinutes, setOvenTimeMinutes] = useState('35');
  const [notes, setNotes] = useState('');
  const [recipeIngredients, setRecipeIngredients] = useState<RecipeIngredientItem[]>([]);
  const [packaging, setPackaging] = useState<PackagingItem[]>([]);
  const [applianceUsage, setApplianceUsage] = useState<ApplianceUsage[]>([]);

  const ingMap = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients]);

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipes.filter((r) => {
      const matchesCat = categoryFilter === 'Todas' || r.category === categoryFilter;
      const matchesQuery = !q || r.name.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [recipes, search, categoryFilter]);

  const openNewRecipe = () => {
    const defaultIng = ingredients[0];
    setEditingRecipe(null);
    setName('');
    setCategory('Doce');
    setYieldQty('12');
    setYieldLabel('unidades');
    setFinalWeightGrams('800');
    setPrepTimeMinutes('30');
    setOvenTimeMinutes('35');
    setNotes('');
    setRecipeIngredients(
      defaultIng
        ? [
            {
              id: createId('ri'),
              ingredientId: defaultIng.id,
              quantity: 100,
              unit: getCompatibleUnitsForIngredient(defaultIng)[0],
            },
          ]
        : []
    );
    setPackaging([]);
    setApplianceUsage(defaultApplianceUsageForNewRecipe(extraCosts));
    setFormError(null);
    setIsEditorOpen(true);
  };

  const openEditRecipe = (rec: Recipe) => {
    setEditingRecipe(rec);
    setName(rec.name);
    setCategory(rec.category);
    setYieldQty(String(rec.yieldQty).replace('.', ','));
    setYieldLabel(rec.yieldLabel);
    setFinalWeightGrams(String(rec.finalWeightGrams).replace('.', ','));
    setPrepTimeMinutes(String(rec.prepTimeMinutes).replace('.', ','));
    setOvenTimeMinutes(String(rec.ovenTimeMinutes).replace('.', ','));
    setNotes(rec.notes || '');
    setRecipeIngredients(rec.ingredients.map((i) => ({ ...i })));
    setPackaging(rec.packaging.map((p) => ({ ...p })));
    setApplianceUsage(getResolvedApplianceUsage(rec, extraCosts));
    setFormError(null);
    setIsEditorOpen(true);
  };

  const addIngredientRow = () => {
    if (ingredients.length === 0) return;
    const first = ingredients[0];
    setRecipeIngredients((prev) => [
      ...prev,
      {
        id: createId('ri'),
        ingredientId: first.id,
        quantity: 100,
        unit: getCompatibleUnitsForIngredient(first)[0],
      },
    ]);
  };

  const updateIngredientRow = (
    rowId: string,
    patch: Partial<RecipeIngredientItem>
  ) => {
    setRecipeIngredients((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        const updated = { ...row, ...patch };
        if (patch.ingredientId) {
          const newIng = ingMap.get(patch.ingredientId);
          const compat = getCompatibleUnitsForIngredient(newIng);
          if (!compat.includes(updated.unit)) {
            updated.unit = compat[0];
          }
        }
        return updated;
      })
    );
  };

  const removeIngredientRow = (rowId: string) => {
    setRecipeIngredients((prev) => prev.filter((r) => r.id !== rowId));
  };

  const addPackagingRow = () => {
    setPackaging((prev) => [
      ...prev,
      { id: createId('pk'), name: '', quantity: 1, unitPrice: 0 },
    ]);
  };

  const updatePackagingRow = (rowId: string, patch: Partial<PackagingItem>) => {
    setPackaging((prev) =>
      prev.map((p) => (p.id === rowId ? { ...p, ...patch } : p))
    );
  };

  const removePackagingRow = (rowId: string) => {
    setPackaging((prev) => prev.filter((p) => p.id !== rowId));
  };

  const autoFillWeightFromIngredients = () => {
    const totalGrams = recipeIngredients.reduce((sum, item) => {
      const ing = ingMap.get(item.ingredientId);
      return sum + calculateRecipeItemCost(item, ing).weightGrams;
    }, 0);
    if (totalGrams > 0) {
      setFinalWeightGrams(String(Math.round(totalGrams)));
    }
  };

  const editorTotals = useMemo(() => {
    const ingTotal = recipeIngredients.reduce((sum, item) => {
      const ing = ingMap.get(item.ingredientId);
      return sum + calculateRecipeItemCost(item, ing).cost;
    }, 0);
    const pkgTotal = packaging.reduce(
      (sum, p) => sum + Math.max(0, p.quantity) * Math.max(0, p.unitPrice),
      0
    );
    return { ingTotal, pkgTotal };
  }, [recipeIngredients, packaging, ingMap]);

  const handleSaveRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Informe o nome da receita.');
      return;
    }

    const yQty = parseDecimal(yieldQty);
    const weight = parseDecimal(finalWeightGrams);
    const prep = parseDecimal(prepTimeMinutes);
    const oven = parseDecimal(ovenTimeMinutes);

    if (Number.isNaN(yQty) || yQty <= 0) {
      setFormError('O rendimento deve ser maior que zero.');
      return;
    }
    if (Number.isNaN(weight) || weight <= 0) {
      setFormError('O peso final em gramas deve ser maior que zero.');
      return;
    }
    if (Number.isNaN(prep) || prep < 0 || Number.isNaN(oven) || oven < 0) {
      setFormError('Os tempos em minutos devem ser valores válidos.');
      return;
    }

    const cleanPackaging = packaging
      .filter((p) => p.name.trim() !== '')
      .map((p) => ({
        ...p,
        name: p.name.trim(),
        quantity: Math.max(0, p.quantity),
        unitPrice: Math.max(0, p.unitPrice),
      }));

    const payload: Recipe = {
      id: editingRecipe ? editingRecipe.id : createId('rec'),
      name: trimmed,
      category,
      yieldQty: yQty,
      yieldLabel: yieldLabel.trim() || 'unidades',
      finalWeightGrams: weight,
      prepTimeMinutes: prep,
      ovenTimeMinutes: oven,
      profitMarginPercent: editingRecipe ? editingRecipe.profitMarginPercent : 100,
      ingredients: recipeIngredients.filter((i) => i.quantity > 0),
      packaging: cleanPackaging,
      applianceUsage: applianceUsage.map((u) => ({
        ...u,
        minutes: Math.max(0, u.minutes || 0),
      })),
      notes: notes.trim(),
    };

    if (editingRecipe) {
      onUpdateRecipe(payload);
    } else {
      onAddRecipe(payload);
    }
    setIsEditorOpen(false);
  };

  const getHouseholdHint = (item: RecipeIngredientItem, ing?: Ingredient) => {
    if (!ing) return null;
    if (item.unit === 'xicara') {
      const g = ing.gramsPerCup || (ing.packageUnit === 'ml' || ing.packageUnit === 'L' ? 240 : DEFAULT_HOUSEHOLD_GRAMS.xicara);
      return `1 xíc = ${g}${ing.packageUnit === 'ml' || ing.packageUnit === 'L' ? 'ml' : 'g'}`;
    }
    if (item.unit === 'colher_sopa') {
      const g = ing.gramsPerTablespoon || (ing.packageUnit === 'ml' || ing.packageUnit === 'L' ? 15 : DEFAULT_HOUSEHOLD_GRAMS.colher_sopa);
      return `1 col. sopa = ${g}${ing.packageUnit === 'ml' || ing.packageUnit === 'L' ? 'ml' : 'g'}`;
    }
    if (item.unit === 'colher_cha') {
      const g = ing.gramsPerTeaspoon || (ing.packageUnit === 'ml' || ing.packageUnit === 'L' ? 5 : DEFAULT_HOUSEHOLD_GRAMS.colher_cha);
      return `1 col. chá = ${g}${ing.packageUnit === 'ml' || ing.packageUnit === 'L' ? 'ml' : 'g'}`;
    }
    return null;
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-choco-900">
            Receitas
          </h1>
          <p className="mt-1 text-sm text-choco-500">
            Monte suas receitas com ingredientes, embalagens e tempos de produção.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewRecipe}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-choco-800 px-5 py-3 text-sm font-semibold text-cream-50 shadow-sm transition-colors hover:bg-choco-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-5 w-5" />
          <span>Nova receita</span>
        </button>
      </div>

      {/* Filtros e busca */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-2xl border border-choco-200 bg-white p-1 self-start">
          {(['Todas', 'Doce', 'Salgado'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[40px] rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-rose-100 text-choco-900'
                  : 'text-choco-500 hover:text-choco-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-choco-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar receita..."
            className="w-full min-h-[44px] rounded-2xl border border-choco-200 bg-white pl-10 pr-4 text-sm text-choco-900 placeholder:text-choco-300 focus:border-choco-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Cards de receitas */}
      {filteredRecipes.length === 0 ? (
        <div className="rounded-3xl border border-choco-200 bg-white p-8 text-center">
          <p className="text-base font-medium text-choco-800">
            Nenhuma receita encontrada.
          </p>
          <p className="mt-1 text-sm text-choco-500">
            Crie uma nova receita para calcular seus custos e preço de venda.
          </p>
          <button
            type="button"
            onClick={openNewRecipe}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-100 px-5 py-2.5 text-sm font-semibold text-choco-900 hover:bg-rose-200 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Criar primeira receita</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredRecipes.map((rec) => {
            const breakdown = calculateRecipeCostBreakdown(rec, ingredients, extraCosts);
            return (
              <article
                key={rec.id}
                className="flex flex-col justify-between rounded-3xl border border-choco-200 bg-white p-5 transition-colors hover:border-choco-300"
              >
                <div>
                  <div className="text-xs font-medium text-choco-500">
                    <span>{rec.category}</span>
                    <span aria-hidden="true"> · </span>
                    <span>
                      {formatNumberBR(rec.yieldQty, rec.yieldQty % 1 === 0 ? 0 : 1)} {rec.yieldLabel}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{formatNumberBR(rec.finalWeightGrams / 1000, 2)} kg</span>
                  </div>

                  <h2 className="mt-1.5 font-display text-xl font-bold text-choco-900 leading-snug">
                    {rec.name}
                  </h2>

                  {rec.notes && (
                    <p className="mt-1.5 text-xs text-choco-500 line-clamp-2">
                      {rec.notes}
                    </p>
                  )}

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-cream-200 pt-4">
                    <div>
                      <p className="text-xs text-choco-500">Custo total</p>
                      <p className="mt-0.5 font-mono text-lg font-semibold text-choco-900 tabular-nums">
                        {formatBRL(breakdown.totalCost)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-choco-500">Por {rec.yieldLabel.replace(/s$/, '')}</p>
                      <p className="mt-0.5 font-mono text-lg font-semibold text-rose-600 tabular-nums">
                        {formatBRL(breakdown.costPerUnit)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs text-choco-500">
                    <span>
                      {rec.ingredients.length} insumos · {rec.packaging.length} embalagens
                    </span>
                    <span className="tabular-nums">
                      Preparo {rec.prepTimeMinutes}m · Forno {rec.ovenTimeMinutes}m
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-cream-200 pt-3">
                  <button
                    type="button"
                    onClick={() => onOpenResult(rec.id)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-rose-100 px-3.5 py-2 text-xs font-semibold text-choco-900 hover:bg-rose-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Ver resultado</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditRecipe(rec)}
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-choco-700 hover:bg-cream-100 cursor-pointer"
                      aria-label={`Editar ${rec.name}`}
                      title="Editar receita"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateRecipe(rec)}
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-choco-700 hover:bg-cream-100 cursor-pointer"
                      aria-label={`Duplicar ${rec.name}`}
                      title="Duplicar receita"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(rec.id)}
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Excluir ${rec.name}`}
                      title="Excluir receita"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Editor completo da receita */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-choco-900/50 sm:p-4 backdrop-blur-xs">
          <div className="w-full max-w-3xl max-h-[94vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-choco-200 bg-cream-50 p-5 sm:p-7 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-choco-900">
                {editingRecipe ? 'Editar receita' : 'Nova receita'}
              </h2>
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-choco-700 hover:bg-cream-200 cursor-pointer"
                aria-label="Fechar editor"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRecipe} className="mt-5 space-y-6">
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
                  {formError}
                </div>
              )}

              {/* Dados básicos */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-choco-800 mb-1.5">
                    Nome da receita
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Bolo de Cenoura com Brigadeiro"
                    className="w-full min-h-[48px] rounded-xl border border-choco-200 bg-white px-4 text-sm text-choco-900 focus:border-choco-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-choco-800 mb-1.5">
                    Categoria
                  </label>
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-choco-200 bg-white p-1">
                    {(['Doce', 'Salgado'] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCategory(c)}
                        className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                          category === c
                            ? 'bg-rose-100 text-choco-900'
                            : 'text-choco-500 hover:text-choco-900'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                    Rendimento (qtd)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={yieldQty}
                    onChange={(e) => setYieldQty(e.target.value)}
                    placeholder="Ex.: 12"
                    className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-white px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                    Tipo (fatias, un)
                  </label>
                  <input
                    type="text"
                    value={yieldLabel}
                    onChange={(e) => setYieldLabel(e.target.value)}
                    placeholder="fatias / unidades"
                    className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-white px-3 text-sm text-choco-900 focus:border-choco-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                    Peso final (g)
                  </label>
                  <div className="flex gap-1">
                    <input
                      type="text"
                      inputMode="decimal"
                      required
                      value={finalWeightGrams}
                      onChange={(e) => setFinalWeightGrams(e.target.value)}
                      placeholder="1000"
                      className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-white px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={autoFillWeightFromIngredients}
                      title="Estimar peso pela soma dos ingredientes"
                      className="min-h-[46px] rounded-xl border border-choco-200 bg-white px-2.5 text-xs font-semibold text-choco-700 hover:bg-cream-100 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Somar
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 col-span-2 sm:col-span-1">
                  <div>
                    <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                      Preparo (m)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={prepTimeMinutes}
                      onChange={(e) => setPrepTimeMinutes(e.target.value)}
                      className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-white px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                      Forno (m)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={ovenTimeMinutes}
                      onChange={(e) => setOvenTimeMinutes(e.target.value)}
                      className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-white px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {extraCosts.appliances.length > 0 && (
                <div className="border-t border-cream-200 pt-5">
                  <h3 className="text-base font-bold text-choco-900">
                    Aparelhos nesta receita
                  </h3>
                  <p className="mt-1 text-xs text-choco-500">
                    Marque o que foi usado e informe os minutos. A potência vem da aba Custos
                    Extras.
                  </p>
                  <div className="mt-3 space-y-2">
                    {extraCosts.appliances.map((app) => {
                      const usage = applianceUsage.find((u) => u.applianceId === app.id) || {
                        applianceId: app.id,
                        minutes: 0,
                        enabled: false,
                      };
                      const cost =
                        usage.enabled && usage.minutes > 0 && app.watts > 0
                          ? (app.watts / 1000) * (usage.minutes / 60) * extraCosts.kwhPrice
                          : 0;
                      return (
                        <div
                          key={app.id}
                          className="rounded-2xl border border-choco-200 bg-white p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="flex items-center gap-2.5 cursor-pointer min-h-[36px]">
                              <input
                                type="checkbox"
                                checked={usage.enabled}
                                onChange={(e) => {
                                  const enabled = e.target.checked;
                                  setApplianceUsage((prev) => {
                                    const next = getResolvedApplianceUsage(
                                      { applianceUsage: prev },
                                      extraCosts
                                    );
                                    return next.map((u) =>
                                      u.applianceId === app.id
                                        ? {
                                            ...u,
                                            enabled,
                                            minutes:
                                              enabled && u.minutes === 0
                                                ? app.minutes || 0
                                                : u.minutes,
                                          }
                                        : u
                                    );
                                  });
                                }}
                                className="h-5 w-5 rounded accent-choco-800 cursor-pointer"
                              />
                              <span className="text-sm font-semibold text-choco-900">
                                {app.name}
                                <span className="ml-1.5 text-[11px] font-medium text-choco-500">
                                  {app.watts} W
                                </span>
                              </span>
                            </label>
                            <span className="font-mono text-xs font-semibold text-choco-800 tabular-nums">
                              {formatBRL(cost)}
                            </span>
                          </div>
                          <div className="mt-2">
                            <label className="block text-[11px] font-medium text-choco-500 mb-1">
                              Tempo de uso (minutos)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              disabled={!usage.enabled}
                              value={usage.minutes}
                              onChange={(e) => {
                                const minutes = Math.max(0, Number(e.target.value) || 0);
                                setApplianceUsage((prev) => {
                                  const next = getResolvedApplianceUsage(
                                    { applianceUsage: prev },
                                    extraCosts
                                  );
                                  return next.map((u) =>
                                    u.applianceId === app.id ? { ...u, minutes } : u
                                  );
                                });
                              }}
                              className="w-full min-h-[42px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums disabled:opacity-50 focus:border-choco-500 focus:outline-none"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Ingredientes da receita */}
              <div className="border-t border-cream-200 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Utensils className="h-4 w-4 text-choco-700" />
                    <h3 className="text-base font-bold text-choco-900">
                      Ingredientes usados
                    </h3>
                    <span className="font-mono text-sm font-semibold text-rose-600 tabular-nums">
                      ({formatBRL(editorTotals.ingTotal)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={addIngredientRow}
                    disabled={ingredients.length === 0}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-rose-100 px-3.5 py-2 text-xs font-semibold text-choco-900 hover:bg-rose-200 disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Adicionar ingrediente</span>
                  </button>
                </div>

                {ingredients.length === 0 ? (
                  <p className="mt-3 text-sm text-rose-600">
                    Cadastre ingredientes na aba "Ingredientes" antes de adicioná-los aqui.
                  </p>
                ) : recipeIngredients.length === 0 ? (
                  <p className="mt-3 text-sm text-choco-500">
                    Nenhum ingrediente adicionado ainda.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {recipeIngredients.map((item) => {
                      const ing = ingMap.get(item.ingredientId);
                      const compatUnits = getCompatibleUnitsForIngredient(ing);
                      const calc = calculateRecipeItemCost(item, ing);
                      const hint = getHouseholdHint(item, ing);

                      return (
                        <div
                          key={item.id}
                          className="rounded-2xl border border-choco-200 bg-white p-3"
                        >
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-center">
                            <div className="sm:col-span-5">
                              <select
                                value={item.ingredientId}
                                onChange={(e) =>
                                  updateIngredientRow(item.id, {
                                    ingredientId: e.target.value,
                                  })
                                }
                                className="w-full min-h-[44px] rounded-xl border border-choco-200 bg-cream-50 px-3 text-sm text-choco-900 focus:border-choco-500 focus:outline-none"
                              >
                                {ingredients
                                  .slice()
                                  .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
                                  .map((option) => (
                                    <option key={option.id} value={option.id}>
                                      {option.name}
                                    </option>
                                  ))}
                              </select>
                            </div>

                            <div className="grid grid-cols-2 gap-2 sm:col-span-4">
                              <input
                                type="number"
                                step="any"
                                min="0"
                                value={item.quantity}
                                onChange={(e) =>
                                  updateIngredientRow(item.id, {
                                    quantity: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-full min-h-[44px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                              />

                              <select
                                value={item.unit}
                                onChange={(e) =>
                                  updateIngredientRow(item.id, {
                                    unit: e.target.value as UnitType,
                                  })
                                }
                                className="w-full min-h-[44px] rounded-xl border border-choco-200 bg-cream-50 px-2.5 text-sm text-choco-900 focus:border-choco-500 focus:outline-none"
                              >
                                {compatUnits.map((u) => (
                                  <option key={u} value={u}>
                                    {UNIT_SHORT[u]}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="flex items-center justify-between gap-2 sm:col-span-3 sm:justify-end">
                              <span className="font-mono text-sm font-semibold text-choco-900 tabular-nums">
                                {formatBRL(calc.cost)}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeIngredientRow(item.id)}
                                className="flex h-11 w-11 items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                                aria-label="Remover ingrediente"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                          {hint && (
                            <p className="mt-1.5 text-xs text-choco-500">
                              Equivalência usada: {hint}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Embalagens e extras */}
              <div className="border-t border-cream-200 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-choco-700" />
                    <h3 className="text-base font-bold text-choco-900">
                      Embalagens e extras
                    </h3>
                    <span className="font-mono text-sm font-semibold text-rose-600 tabular-nums">
                      ({formatBRL(editorTotals.pkgTotal)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={addPackagingRow}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-rose-100 px-3.5 py-2 text-xs font-semibold text-choco-900 hover:bg-rose-200 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Adicionar embalagem</span>
                  </button>
                </div>

                {packaging.length === 0 ? (
                  <p className="mt-3 text-sm text-choco-500">
                    Adicione caixa, forminha, fita, colherzinha ou etiqueta se desejar.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {packaging.map((pk) => (
                      <div
                        key={pk.id}
                        className="grid grid-cols-1 gap-2.5 rounded-2xl border border-choco-200 bg-white p-3 sm:grid-cols-12 sm:items-center"
                      >
                        <div className="sm:col-span-5">
                          <input
                            type="text"
                            value={pk.name}
                            onChange={(e) =>
                              updatePackagingRow(pk.id, { name: e.target.value })
                            }
                            placeholder="Ex.: Caixa, forminha, fita..."
                            className="w-full min-h-[44px] rounded-xl border border-choco-200 bg-cream-50 px-3 text-sm text-choco-900 focus:border-choco-500 focus:outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:col-span-4">
                          <div>
                            <label className="block text-[11px] text-choco-500 sm:hidden mb-0.5">
                              Qtd
                            </label>
                            <input
                              type="number"
                              step="any"
                              min="0"
                              value={pk.quantity}
                              onChange={(e) =>
                                updatePackagingRow(pk.id, {
                                  quantity: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              aria-label="Quantidade de embalagem"
                              className="w-full min-h-[44px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-choco-500 sm:hidden mb-0.5">
                              Preço unit. (R$)
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={pk.unitPrice}
                              onChange={(e) =>
                                updatePackagingRow(pk.id, {
                                  unitPrice: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              aria-label="Preço unitário da embalagem"
                              className="w-full min-h-[44px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 sm:col-span-3 sm:justify-end">
                          <span className="font-mono text-sm font-semibold text-choco-900 tabular-nums">
                            {formatBRL(pk.quantity * pk.unitPrice)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removePackagingRow(pk.id)}
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                            aria-label="Remover embalagem"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-choco-800 mb-1.5">
                  Observações da receita (opcional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex.: Validade de 5 dias em geladeira, peso unitário de 20 g..."
                  className="w-full rounded-xl border border-choco-200 bg-white px-4 py-2.5 text-sm text-choco-900 focus:border-choco-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-cream-200 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="min-h-[48px] rounded-xl border border-choco-200 bg-white px-5 py-2.5 text-sm font-semibold text-choco-800 hover:bg-cream-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[48px] rounded-xl bg-choco-800 px-6 py-2.5 text-sm font-semibold text-cream-50 hover:bg-choco-900 cursor-pointer"
                >
                  {editingRecipe ? 'Salvar receita' : 'Criar receita'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmação de exclusão de receita */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-choco-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border border-choco-200 bg-cream-50 p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-choco-900">
              Excluir receita?
            </h3>
            <p className="mt-2 text-sm text-choco-700">
              Tem certeza que deseja excluir esta receita? Essa ação não pode ser desfeita.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-choco-200 bg-white text-sm font-semibold text-choco-800 hover:bg-cream-100 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteRecipe(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-600 text-sm font-semibold text-white hover:bg-rose-500 cursor-pointer"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
