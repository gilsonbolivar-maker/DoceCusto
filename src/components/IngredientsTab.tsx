import React, { useMemo, useState } from 'react';
import { Edit2, Plus, Search, Trash2, X } from 'lucide-react';
import { Ingredient, UnitType } from '../types';
import {
  UNIT_LABELS,
  createId,
  formatBRL,
  formatDateBR,
  formatNumberBR,
  getIngredientBaseUnitCost,
} from '../utils/calculations';

interface IngredientsTabProps {
  ingredients: Ingredient[];
  usedInRecipesCount: Record<string, number>;
  onAddIngredient: (ing: Ingredient) => void;
  onUpdateIngredient: (ing: Ingredient) => void;
  onDeleteIngredient: (id: string) => void;
}

interface IngredientFormState {
  name: string;
  packagePrice: string;
  packageQty: string;
  packageUnit: UnitType;
  gramsPerCup: string;
  gramsPerTablespoon: string;
  gramsPerTeaspoon: string;
  gramsPerUnit: string;
}

const EMPTY_FORM: IngredientFormState = {
  name: '',
  packagePrice: '',
  packageQty: '',
  packageUnit: 'kg',
  gramsPerCup: '',
  gramsPerTablespoon: '',
  gramsPerTeaspoon: '',
  gramsPerUnit: '',
};

function parseDecimal(val: string): number {
  const normalized = val.replace(',', '.').trim();
  const num = Number(normalized);
  return Number.isFinite(num) ? num : NaN;
}

export const IngredientsTab: React.FC<IngredientsTabProps> = ({
  ingredients,
  usedInRecipesCount,
  onAddIngredient,
  onUpdateIngredient,
  onDeleteIngredient,
}) => {
  const [search, setSearch] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<IngredientFormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? ingredients.filter((i) => i.name.toLowerCase().includes(q))
      : ingredients;
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [ingredients, search]);

  const openNewForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (ing: Ingredient) => {
    setEditingId(ing.id);
    setForm({
      name: ing.name,
      packagePrice: String(ing.packagePrice).replace('.', ','),
      packageQty: String(ing.packageQty).replace('.', ','),
      packageUnit: ing.packageUnit,
      gramsPerCup: ing.gramsPerCup ? String(ing.gramsPerCup).replace('.', ',') : '',
      gramsPerTablespoon: ing.gramsPerTablespoon
        ? String(ing.gramsPerTablespoon).replace('.', ',')
        : '',
      gramsPerTeaspoon: ing.gramsPerTeaspoon
        ? String(ing.gramsPerTeaspoon).replace('.', ',')
        : '',
      gramsPerUnit: ing.gramsPerUnit ? String(ing.gramsPerUnit).replace('.', ',') : '',
    });
    setError(null);
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setError('Informe o nome do ingrediente.');
      return;
    }

    const price = parseDecimal(form.packagePrice);
    if (Number.isNaN(price) || price < 0) {
      setError('Informe um preço pago válido (maior ou igual a zero).');
      return;
    }

    const qty = parseDecimal(form.packageQty);
    if (Number.isNaN(qty) || qty <= 0) {
      setError('A quantidade da embalagem deve ser maior que zero.');
      return;
    }

    const cup = form.gramsPerCup.trim() ? parseDecimal(form.gramsPerCup) : undefined;
    const tbsp = form.gramsPerTablespoon.trim()
      ? parseDecimal(form.gramsPerTablespoon)
      : undefined;
    const tsp = form.gramsPerTeaspoon.trim() ? parseDecimal(form.gramsPerTeaspoon) : undefined;
    const unitG = form.gramsPerUnit.trim() ? parseDecimal(form.gramsPerUnit) : undefined;

    if (
      (cup !== undefined && (Number.isNaN(cup) || cup <= 0)) ||
      (tbsp !== undefined && (Number.isNaN(tbsp) || tbsp <= 0)) ||
      (tsp !== undefined && (Number.isNaN(tsp) || tsp <= 0)) ||
      (unitG !== undefined && (Number.isNaN(unitG) || unitG <= 0))
    ) {
      setError('Os pesos de conversão devem ser números positivos.');
      return;
    }

    const isHouseholdPkg =
      form.packageUnit === 'xicara' ||
      form.packageUnit === 'colher_sopa' ||
      form.packageUnit === 'colher_cha';

    if (
      isHouseholdPkg &&
      ((form.packageUnit === 'xicara' && !cup) ||
        (form.packageUnit === 'colher_sopa' && !tbsp) ||
        (form.packageUnit === 'colher_cha' && !tsp))
    ) {
      setError('Para embalagem em colher ou xícara, informe quantos gramas ela pesa.');
      return;
    }

    const payload: Ingredient = {
      id: editingId || createId('ing'),
      name: trimmedName,
      packagePrice: price,
      packageQty: qty,
      packageUnit: form.packageUnit,
      gramsPerCup: cup,
      gramsPerTablespoon: tbsp,
      gramsPerTeaspoon: tsp,
      gramsPerUnit: unitG,
      updatedAt: new Date().toISOString(),
    };

    if (editingId) {
      onUpdateIngredient(payload);
    } else {
      onAddIngredient(payload);
    }
    setIsFormOpen(false);
    setEditingId(null);
  };

  const renderBaseCostText = (ing: Ingredient) => {
    const { baseUnit, costPerBaseUnit } = getIngredientBaseUnitCost(ing);
    if (baseUnit === 'unidade') {
      return `${formatBRL(costPerBaseUnit)} / un`;
    }
    if (baseUnit === 'g') {
      return `${formatBRL(costPerBaseUnit, 4)} / g · ${formatBRL(costPerBaseUnit * 1000)} / kg`;
    }
    return `${formatBRL(costPerBaseUnit, 4)} / ml · ${formatBRL(costPerBaseUnit * 1000)} / L`;
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-choco-900">
            Ingredientes e insumos
          </h1>
          <p className="mt-1 text-sm text-choco-500">
            Atualize preços e medidas caseiras aqui. Todas as receitas são recalculadas na hora.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-choco-800 px-5 py-3 text-sm font-semibold text-cream-50 shadow-sm transition-colors hover:bg-choco-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-5 w-5" />
          <span>Novo ingrediente</span>
        </button>
      </div>

      {/* Busca */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-choco-500" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar ingrediente (ex.: chocolate, farinha, leite...)"
          className="w-full min-h-[48px] rounded-2xl border border-choco-200 bg-white pl-12 pr-4 text-sm text-choco-900 placeholder:text-choco-300 focus:border-choco-500 focus:outline-none"
        />
      </div>

      {/* Lista de ingredientes */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-choco-200 bg-white p-8 text-center">
          <p className="text-base font-medium text-choco-800">
            {search ? 'Nenhum ingrediente encontrado para essa busca.' : 'Nenhum ingrediente cadastrado ainda.'}
          </p>
          <p className="mt-1 text-sm text-choco-500">
            Cadastre seus insumos com preço da embalagem para montar as receitas.
          </p>
          {!search && (
            <button
              type="button"
              onClick={openNewForm}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-100 px-5 py-2.5 text-sm font-semibold text-choco-900 hover:bg-rose-200 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Cadastrar primeiro ingrediente</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ing) => {
            const recipeCount = usedInRecipesCount[ing.id] || 0;
            return (
              <article
                key={ing.id}
                className="flex flex-col justify-between rounded-3xl border border-choco-200 bg-white p-5 transition-colors hover:border-choco-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-base font-bold text-choco-900 leading-snug">
                      {ing.name}
                    </h2>
                    <span className="font-mono text-base font-semibold text-choco-900 tabular-nums shrink-0">
                      {formatBRL(ing.packagePrice)}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-choco-500">
                    Embalagem: <strong className="font-semibold text-choco-800 tabular-nums">{formatNumberBR(ing.packageQty, ing.packageQty % 1 === 0 ? 0 : 2)} {UNIT_LABELS[ing.packageUnit]}</strong>
                  </p>

                  <div className="mt-3 border-t border-cream-200 pt-3">
                    <p className="text-xs font-medium text-choco-500">Custo calculado</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-rose-600 tabular-nums">
                      {renderBaseCostText(ing)}
                    </p>
                  </div>

                  {(ing.gramsPerCup || ing.gramsPerTablespoon || ing.gramsPerTeaspoon || ing.gramsPerUnit) && (
                    <p className="mt-2.5 text-xs text-choco-500 leading-relaxed">
                      {[
                        ing.gramsPerCup ? `1 xíc = ${ing.gramsPerCup} g` : null,
                        ing.gramsPerTablespoon ? `1 col. sopa = ${ing.gramsPerTablespoon} g` : null,
                        ing.gramsPerTeaspoon ? `1 col. chá = ${ing.gramsPerTeaspoon} g` : null,
                        ing.gramsPerUnit ? `1 un = ${ing.gramsPerUnit} g` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-cream-200 pt-3">
                  <div className="text-xs text-choco-500">
                    <span>Atualizado em {formatDateBR(ing.updatedAt)}</span>
                    {recipeCount > 0 && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{recipeCount} {recipeCount === 1 ? 'receita' : 'receitas'}</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(ing)}
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-choco-700 hover:bg-cream-100 cursor-pointer"
                      aria-label={`Editar ${ing.name}`}
                      title="Editar ingrediente"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(ing.id)}
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Excluir ${ing.name}`}
                      title="Excluir ingrediente"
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

      {/* Modal de cadastro / edição */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-choco-900/50 sm:p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-choco-200 bg-cream-50 p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-choco-900">
                {editingId ? 'Editar ingrediente' : 'Novo ingrediente'}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-choco-700 hover:bg-cream-200 cursor-pointer"
                aria-label="Fechar formulário"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-choco-800 mb-1.5">
                  Nome do ingrediente
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex.: Farinha de trigo, Leite condensado..."
                  className="w-full min-h-[48px] rounded-xl border border-choco-200 bg-white px-4 text-sm text-choco-900 focus:border-choco-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-choco-800 mb-1.5">
                    Preço pago na embalagem (R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={form.packagePrice}
                    onChange={(e) => setForm({ ...form, packagePrice: e.target.value })}
                    placeholder="Ex.: 6,90"
                    className="w-full min-h-[48px] rounded-xl border border-choco-200 bg-white px-4 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-choco-800 mb-1.5">
                    Quantidade da embalagem
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={form.packageQty}
                    onChange={(e) => setForm({ ...form, packageQty: e.target.value })}
                    placeholder="Ex.: 1 ou 395"
                    className="w-full min-h-[48px] rounded-xl border border-choco-200 bg-white px-4 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-choco-800 mb-1.5">
                  Unidade da embalagem
                </label>
                <select
                  value={form.packageUnit}
                  onChange={(e) => setForm({ ...form, packageUnit: e.target.value as UnitType })}
                  className="w-full min-h-[48px] rounded-xl border border-choco-200 bg-white px-4 text-sm text-choco-900 focus:border-choco-500 focus:outline-none"
                >
                  {(Object.keys(UNIT_LABELS) as UnitType[]).map((u) => (
                    <option key={u} value={u}>
                      {UNIT_LABELS[u]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="border-t border-cream-200 pt-4">
                <p className="text-sm font-semibold text-choco-900">
                  Conversão para medidas caseiras e unidade
                </p>
                <p className="mt-0.5 text-xs text-choco-500">
                  Informe quantos gramas (ou ml) equivalem para usar xícaras ou colheres nas receitas.
                </p>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-choco-700 mb-1">
                      1 xícara (g / ml)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={form.gramsPerCup}
                      onChange={(e) => setForm({ ...form, gramsPerCup: e.target.value })}
                      placeholder="Ex.: 120"
                      className="w-full min-h-[44px] rounded-xl border border-choco-200 bg-white px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-choco-700 mb-1">
                      1 colher sopa (g / ml)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={form.gramsPerTablespoon}
                      onChange={(e) => setForm({ ...form, gramsPerTablespoon: e.target.value })}
                      placeholder="Ex.: 15"
                      className="w-full min-h-[44px] rounded-xl border border-choco-200 bg-white px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-choco-700 mb-1">
                      1 colher chá (g / ml)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={form.gramsPerTeaspoon}
                      onChange={(e) => setForm({ ...form, gramsPerTeaspoon: e.target.value })}
                      placeholder="Ex.: 5"
                      className="w-full min-h-[44px] rounded-xl border border-choco-200 bg-white px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-choco-700 mb-1">
                      Peso de 1 unidade (g)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={form.gramsPerUnit}
                      onChange={(e) => setForm({ ...form, gramsPerUnit: e.target.value })}
                      placeholder="Ex.: 50 (ovo)"
                      className="w-full min-h-[44px] rounded-xl border border-choco-200 bg-white px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="min-h-[48px] rounded-xl border border-choco-200 bg-white px-5 py-2.5 text-sm font-semibold text-choco-800 hover:bg-cream-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[48px] rounded-xl bg-choco-800 px-6 py-2.5 text-sm font-semibold text-cream-50 hover:bg-choco-900 cursor-pointer"
                >
                  {editingId ? 'Salvar alterações' : 'Adicionar ingrediente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmação de exclusão */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-choco-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border border-choco-200 bg-cream-50 p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-choco-900">
              Excluir ingrediente?
            </h3>
            <p className="mt-2 text-sm text-choco-700 leading-relaxed">
              {(usedInRecipesCount[confirmDeleteId] || 0) > 0
                ? `Este ingrediente está sendo usado em ${usedInRecipesCount[confirmDeleteId]} receita(s). Se excluir, ele será removido dessas receitas.`
                : 'Tem certeza que deseja excluir este ingrediente da sua lista?'}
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
                  onDeleteIngredient(confirmDeleteId);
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
