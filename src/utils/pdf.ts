import { jsPDF } from 'jspdf';
import { ExtraCostsConfig, Ingredient, Recipe } from '../types';
import {
  UNIT_SHORT,
  calculateRecipeCostBreakdown,
  calculateRecipeItemCost,
  formatBRL,
  formatNumberBR,
} from './calculations';

function safeName(name: string): string {
  return name.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'receita';
}

export async function downloadRecipePdf(
  recipe: Recipe,
  ingredients: Ingredient[],
  extraCosts: ExtraCostsConfig
): Promise<void> {
  const breakdown = calculateRecipeCostBreakdown(recipe, ingredients, extraCosts);
  const ingMap = new Map(ingredients.map((i) => [i.id, i]));
  const unitSingular = recipe.yieldLabel.replace(/s$/, '') || 'unidade';
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 16;
  let y = 18;

  const line = (text: string, opts?: { bold?: boolean; size?: number; color?: [number, number, number] }) => {
    if (y > 280) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    doc.setFontSize(opts?.size ?? 11);
    if (opts?.color) doc.setTextColor(...opts.color);
    else doc.setTextColor(59, 33, 24);
    doc.text(text, margin, y);
    y += (opts?.size ?? 11) * 0.5 + 2;
  };

  const row = (label: string, value: string, bold = false) => {
    if (y > 280) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(11);
    doc.setTextColor(59, 33, 24);
    doc.text(label, margin, y);
    doc.text(value, pageW - margin, y, { align: 'right' });
    y += 7;
  };

  doc.setFillColor(253, 248, 245);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(59, 33, 24);
  doc.text('Custo Doce', margin, 17);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(122, 82, 67);
  doc.text('Ficha de custos e preco de venda', margin + 38, 17);
  y = 36;

  line(recipe.name, { bold: true, size: 16 });
  line(
    `${recipe.category}  ·  ${recipe.yieldQty} ${recipe.yieldLabel}  ·  ${formatNumberBR(breakdown.estimatedWeightGrams / 1000, 2)} kg`,
    { size: 10, color: [122, 82, 67] }
  );
  y += 2;

  line('Detalhamento dos custos', { bold: true, size: 12 });
  y += 1;
  row('Ingredientes', formatBRL(breakdown.ingredientsCost));
  row('Embalagens e extras', formatBRL(breakdown.packagingCost));
  row(
    extraCosts.ovenType === 'gas' ? 'Gas do forno + aparelhos' : 'Energia do forno + aparelhos',
    formatBRL(breakdown.energyAndGasCost)
  );
  row('Deslocamento e frete', formatBRL(breakdown.transportCost));
  row(extraCosts.laborEnabled ? 'Mao de obra' : 'Mao de obra (desativada)', formatBRL(breakdown.laborCost));
  doc.setDrawColor(223, 207, 198);
  doc.line(margin, y - 3, pageW - margin, y - 3);
  row('CUSTO TOTAL', formatBRL(breakdown.totalCost), true);
  y += 2;
  row(`Custo por ${unitSingular}`, formatBRL(breakdown.costPerUnit));
  row('Custo por kg', formatBRL(breakdown.costPerKg));
  y += 3;

  line('Preco de venda sugerido', { bold: true, size: 12 });
  y += 1;
  row(`Margem de lucro`, `${formatNumberBR(recipe.profitMarginPercent, 0)}%`);
  row('Preco total da receita', formatBRL(breakdown.suggestedSaleTotal), true);
  row(`Preco por ${unitSingular}`, formatBRL(breakdown.suggestedSalePerUnit), true);
  row('Lucro por ' + unitSingular, formatBRL(breakdown.profitPerUnit));
  y += 3;

  line('Insumos da receita', { bold: true, size: 12 });
  y += 1;
  for (const item of recipe.ingredients) {
    const ing = ingMap.get(item.ingredientId);
    const calc = calculateRecipeItemCost(item, ing);
    const label = `${ing?.name || 'Ingrediente'} · ${formatNumberBR(item.quantity, item.quantity % 1 === 0 ? 0 : 2)} ${UNIT_SHORT[item.unit]}`;
    row(label, formatBRL(calc.cost));
  }
  for (const pk of recipe.packaging) {
    row(
      `[Embalagem] ${pk.name} · ${formatNumberBR(pk.quantity, 0)} un`,
      formatBRL(pk.quantity * pk.unitPrice)
    );
  }

  y += 8;
  const generated = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

  doc.setDrawColor(223, 207, 198);
  doc.line(margin, y, pageW - margin, y);
  y += 8;

  const markUrl = `${import.meta.env.BASE_URL}pixelnexo-mark.png`;
  try {
    const res = await fetch(markUrl);
    if (res.ok) {
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = '';
      bytes.forEach((b) => {
        binary += String.fromCharCode(b);
      });
      const dataUrl = `data:image/png;base64,${btoa(binary)}`;
      const markH = 10;
      const markW = markH * (88 / 54);
      doc.addImage(dataUrl, 'PNG', margin, y - 6, markW, markH);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(59, 33, 24);
      doc.text('Um app PixelNexo BR', margin + markW + 3, y);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(122, 82, 67);
      doc.text(`pixelnexo.com.br  ·  Gerado pelo Custo Doce em ${generated}`, margin + markW + 3, y + 4.5);
    } else {
      throw new Error('mark missing');
    }
  } catch {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(59, 33, 24);
    doc.text('Um app PixelNexo BR', margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(122, 82, 67);
    doc.text(`pixelnexo.com.br  ·  Gerado pelo Custo Doce em ${generated}`, margin, y + 4.5);
  }

  doc.save(`custo-doce-${safeName(recipe.name).toLowerCase().replace(/\s+/g, '-')}.pdf`);
}
