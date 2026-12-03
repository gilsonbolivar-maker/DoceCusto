import React, { useMemo, useState } from 'react';
import { Check, FileDown, Printer, Share2 } from 'lucide-react';
import { ExtraCostsConfig, Ingredient, Recipe } from '../types';
import {
  UNIT_SHORT,
  calculateRecipeCostBreakdown,
  calculateRecipeItemCost,
  formatBRL,
  formatNumberBR,
} from '../utils/calculations';
import { PieChart, PieSlice } from './PieChart';

interface ResultTabProps {
  recipes: Recipe[];
  ingredients: Ingredient[];
  extraCosts: ExtraCostsConfig;
  selectedRecipeId: string;
  onSelectRecipe: (id: string) => void;
  onUpdateRecipeMargin: (recipeId: string, marginPercent: number) => void;
}

export const ResultTab: React.FC<ResultTabProps> = ({
  recipes,
  ingredients,
  extraCosts,
  selectedRecipeId,
  onSelectRecipe,
  onUpdateRecipeMargin,
}) => {
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) || recipes[0] || null,
    [recipes, selectedRecipeId]
  );

  const ingMap = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients]);

  if (!selectedRecipe) {
    return (
      <section className="rounded-3xl border border-choco-200 bg-white p-8 text-center">
        <h1 className="font-display text-2xl font-bold text-choco-900">Resultado</h1>
        <p className="mt-2 text-sm text-choco-500">
          Cadastre pelo menos uma receita na aba "Receitas" para ver os custos e o preço de venda sugerido.
        </p>
      </section>
    );
  }

  const breakdown = calculateRecipeCostBreakdown(selectedRecipe, ingredients, extraCosts);
  const unitSingular = selectedRecipe.yieldLabel.replace(/s$/, '') || 'unidade';

  const pieSlices: PieSlice[] = [
    {
      id: 'ingredients',
      label: 'Ingredientes',
      value: breakdown.ingredientsCost,
      color: '#5C3A2E',
    },
    {
      id: 'packaging',
      label: 'Embalagens',
      value: breakdown.packagingCost,
      color: '#E598A8',
    },
    {
      id: 'energy',
      label: extraCosts.ovenType === 'gas' ? 'Gás e energia' : 'Energia elétrica',
      value: breakdown.energyAndGasCost,
      color: '#C88D6B',
    },
    {
      id: 'transport',
      label: 'Deslocamento / frete',
      value: breakdown.transportCost,
      color: '#B84B62',
    },
    {
      id: 'labor',
      label: 'Mão de obra',
      value: breakdown.laborCost,
      color: '#9C7B6E',
    },
  ];

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    const { downloadRecipePdf } = await import('../utils/pdf');
    await downloadRecipePdf(selectedRecipe, ingredients, extraCosts);
  };

  const handleShare = async () => {
    const lines = [
      `*Ficha de Custos — ${selectedRecipe.name}*`,
      `Categoria: ${selectedRecipe.category}`,
      `Rendimento: ${selectedRecipe.yieldQty} ${selectedRecipe.yieldLabel} (${formatNumberBR(breakdown.estimatedWeightGrams / 1000, 2)} kg)`,
      '',
      `• Ingredientes: ${formatBRL(breakdown.ingredientsCost)}`,
      `• Embalagens e extras: ${formatBRL(breakdown.packagingCost)}`,
      `• Gás / energia: ${formatBRL(breakdown.energyAndGasCost)}`,
      `• Deslocamento / frete: ${formatBRL(breakdown.transportCost)}`,
      `• Mão de obra: ${formatBRL(breakdown.laborCost)}`,
      `*CUSTO TOTAL: ${formatBRL(breakdown.totalCost)}*`,
      `Custo por ${unitSingular}: ${formatBRL(breakdown.costPerUnit)}`,
      `Custo por kg: ${formatBRL(breakdown.costPerKg)}`,
      '',
      `Margem de lucro: ${formatNumberBR(selectedRecipe.profitMarginPercent, 0)}%`,
      `*Preço sugerido (receita): ${formatBRL(breakdown.suggestedSaleTotal)}*`,
      `*Preço sugerido (por ${unitSingular}): ${formatBRL(breakdown.suggestedSalePerUnit)}*`,
      `Lucro por ${unitSingular}: ${formatBRL(breakdown.profitPerUnit)}`,
    ];

    const shareText = lines.join('\n');

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Custo Doce — ${selectedRecipe.name}`,
          text: shareText,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setShareFeedback('Resumo copiado para compartilhar!');
      setTimeout(() => setShareFeedback(null), 3000);
    } catch {
      setShareFeedback('Use o botão Baixar PDF para salvar a ficha.');
      setTimeout(() => setShareFeedback(null), 3000);
    }
  };

  const costRows = [
    { label: 'Ingredientes', value: breakdown.ingredientsCost },
    { label: 'Embalagens e extras', value: breakdown.packagingCost },
    {
      label:
        extraCosts.ovenType === 'gas'
          ? 'Gás do forno + aparelhos'
          : 'Energia do forno + aparelhos',
      value: breakdown.energyAndGasCost,
    },
    { label: 'Deslocamento e frete', value: breakdown.transportCost },
    {
      label: extraCosts.laborEnabled ? 'Mão de obra' : 'Mão de obra (desativada)',
      value: breakdown.laborCost,
    },
  ];

  return (
    <section className="space-y-6">
      {/* Cabeçalho e seletor de receita (oculto na impressão) */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-choco-900">
            Resultado e preço de venda
          </h1>
          <p className="mt-1 text-sm text-choco-500">
            Veja todos os custos detalhados, ajuste sua margem e gere a ficha da receita.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-choco-200 bg-white px-4 py-2.5 text-sm font-semibold text-choco-900 hover:bg-cream-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {shareFeedback ? <Check className="h-4 w-4 text-rose-600" /> : <Share2 className="h-4 w-4" />}
            <span>{shareFeedback ? 'Copiado!' : 'Compartilhar'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-choco-200 bg-white px-4 py-2.5 text-sm font-semibold text-choco-900 hover:bg-cream-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-choco-800 px-5 py-2.5 text-sm font-semibold text-cream-50 hover:bg-choco-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="h-4 w-4" />
            <span>Baixar PDF</span>
          </button>
        </div>
      </div>

      {/* Seletor de receitas */}
      <div className="no-print flex items-center gap-2 overflow-x-auto pb-1">
        {recipes.map((rec) => {
          const active = rec.id === selectedRecipe.id;
          return (
            <button
              key={rec.id}
              type="button"
              onClick={() => onSelectRecipe(rec.id)}
              className={`min-h-[44px] rounded-2xl border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-choco-800 bg-choco-800 text-cream-50'
                  : 'border-choco-200 bg-white text-choco-800 hover:bg-cream-100'
              }`}
            >
              {rec.name}
            </button>
          );
        })}
      </div>

      {/* Cabeçalho da ficha na impressão */}
      <div className="hidden print-only border-b border-choco-200 pb-4 mb-4">
        <p className="text-xs font-semibold text-choco-500">Custo Doce — Ficha Técnica de Custos</p>
        <h1 className="font-display text-2xl font-bold text-choco-900 mt-1">
          {selectedRecipe.name}
        </h1>
        <p className="text-sm text-choco-700 mt-1">
          {selectedRecipe.category} · Rendimento: {selectedRecipe.yieldQty} {selectedRecipe.yieldLabel} · Peso final: {formatNumberBR(breakdown.estimatedWeightGrams / 1000, 2)} kg
        </p>
      </div>

      {/* KPIs principais */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="print-card rounded-3xl border border-choco-200 bg-white p-5">
          <p className="text-xs font-medium text-choco-500">Custo total da receita</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-choco-900 tabular-nums">
            {formatBRL(breakdown.totalCost)}
          </p>
          <p className="mt-1 text-xs text-choco-500">
            {formatNumberBR(selectedRecipe.yieldQty, selectedRecipe.yieldQty % 1 === 0 ? 0 : 1)}{' '}
            {selectedRecipe.yieldLabel}
          </p>
        </div>

        <div className="print-card rounded-3xl border border-choco-200 bg-white p-5">
          <p className="text-xs font-medium text-choco-500">Custo por {unitSingular}</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-choco-900 tabular-nums">
            {formatBRL(breakdown.costPerUnit)}
          </p>
          <p className="mt-1 text-xs text-choco-500 font-mono tabular-nums">
            {formatBRL(breakdown.costPerKg)} / kg
          </p>
        </div>

        <div className="print-card rounded-3xl border border-rose-200 bg-rose-50/70 p-5">
          <p className="text-xs font-medium text-rose-600">
            Venda sugerida ({unitSingular})
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-choco-900 tabular-nums">
            {formatBRL(breakdown.suggestedSalePerUnit)}
          </p>
          <p className="mt-1 text-xs text-choco-700 font-mono tabular-nums">
            Receita: {formatBRL(breakdown.suggestedSaleTotal)}
          </p>
        </div>

        <div className="print-card rounded-3xl border border-choco-200 bg-white p-5">
          <p className="text-xs font-medium text-choco-500">
            Lucro por {unitSingular}
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-rose-600 tabular-nums">
            {formatBRL(breakdown.profitPerUnit)}
          </p>
          <p className="mt-1 text-xs text-choco-500 font-mono tabular-nums">
            Total: {formatBRL(breakdown.profitTotal)}
          </p>
        </div>
      </div>

      {/* Detalhamento + Gráfico de Pizza + Margem */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Composição do Custo + Margem */}
        <div className="space-y-6 lg:col-span-5">
          <article className="print-card rounded-3xl border border-choco-200 bg-white p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-choco-900">
              Detalhamento dos custos
            </h2>
            <div className="mt-4 divide-y divide-cream-200">
              {costRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <span className="text-choco-700">{row.label}</span>
                  <span className="font-mono font-semibold text-choco-900 tabular-nums">
                    {formatBRL(row.value)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between gap-4 pt-3.5 text-base font-bold text-choco-900">
                <span>CUSTO TOTAL</span>
                <span className="font-mono text-lg text-rose-600 tabular-nums">
                  {formatBRL(breakdown.totalCost)}
                </span>
              </div>
            </div>
          </article>

          <article className="print-card rounded-3xl border border-choco-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-choco-900">
                Margem de lucro
              </h2>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min="0"
                  max="1000"
                  step="5"
                  value={selectedRecipe.profitMarginPercent}
                  onChange={(e) =>
                    onUpdateRecipeMargin(
                      selectedRecipe.id,
                      Math.max(0, Number(e.target.value) || 0)
                    )
                  }
                  aria-label="Margem de lucro em porcentagem"
                  className="w-24 min-h-[44px] rounded-xl border border-choco-200 bg-cream-50 px-3 text-right font-mono text-base font-bold text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                />
                <span className="font-mono text-base font-bold text-choco-700">%</span>
              </div>
            </div>

            <input
              type="range"
              min="0"
              max="300"
              step="5"
              value={Math.min(300, selectedRecipe.profitMarginPercent)}
              onChange={(e) =>
                onUpdateRecipeMargin(selectedRecipe.id, Number(e.target.value))
              }
              className="no-print mt-4 w-full accent-choco-800 cursor-pointer"
            />

            <div className="no-print mt-3 flex flex-wrap gap-2">
              {[50, 80, 100, 120, 150, 200].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onUpdateRecipeMargin(selectedRecipe.id, preset)}
                  className={`min-h-[38px] rounded-xl px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    selectedRecipe.profitMarginPercent === preset
                      ? 'bg-choco-800 text-cream-50'
                      : 'bg-cream-100 text-choco-800 hover:bg-cream-200'
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>

            <div className="mt-4 border-t border-cream-200 pt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-choco-600">Preço de venda total sugerido</span>
                <span className="font-mono font-bold text-choco-900 tabular-nums">
                  {formatBRL(breakdown.suggestedSaleTotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-choco-600">Preço sugerido por kg</span>
                <span className="font-mono font-semibold text-choco-800 tabular-nums">
                  {formatBRL(breakdown.suggestedSalePerKg)}
                </span>
              </div>
            </div>
          </article>
        </div>

        {/* Gráfico de pizza */}
        <article className="print-card rounded-3xl border border-choco-200 bg-white p-5 sm:p-6 lg:col-span-7 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-choco-900">
              Peso de cada parte no custo total
            </h2>
            <p className="mt-1 text-xs text-choco-500">
              Toque ou passe o mouse nas fatias para ver quanto cada etapa representa.
            </p>
          </div>

          <div className="my-6">
            <PieChart slices={pieSlices} total={breakdown.totalCost} />
          </div>

          {/* Ficha técnica resumida dos insumos */}
          <div className="border-t border-cream-200 pt-4">
            <h3 className="text-sm font-bold text-choco-900">
              Lista de insumos da receita ({selectedRecipe.ingredients.length})
            </h3>
            <div className="mt-2.5 max-h-60 overflow-y-auto print:max-h-none divide-y divide-cream-100 text-xs">
              {selectedRecipe.ingredients.map((item) => {
                const ing = ingMap.get(item.ingredientId);
                const cost = calculateRecipeItemCost(item, ing).cost;
                return (
                  <div key={item.id} className="flex items-center justify-between py-2 gap-3">
                    <span className="text-choco-800 truncate">
                      {ing ? ing.name : 'Ingrediente removido'} ·{' '}
                      <span className="text-choco-500">
                        {formatNumberBR(item.quantity, item.quantity % 1 === 0 ? 0 : 2)}{' '}
                        {UNIT_SHORT[item.unit]}
                      </span>
                    </span>
                    <span className="font-mono font-semibold text-choco-900 tabular-nums shrink-0">
                      {formatBRL(cost)}
                    </span>
                  </div>
                );
              })}
              {selectedRecipe.packaging.map((pk) => (
                <div key={pk.id} className="flex items-center justify-between py-2 gap-3">
                  <span className="text-choco-800 truncate">
                    [Embalagem] {pk.name} ·{' '}
                    <span className="text-choco-500">
                      {formatNumberBR(pk.quantity, pk.quantity % 1 === 0 ? 0 : 2)} un
                    </span>
                  </span>
                  <span className="font-mono font-semibold text-choco-900 tabular-nums shrink-0">
                    {formatBRL(pk.quantity * pk.unitPrice)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </article>
      </div>
    </section>
  );
};
