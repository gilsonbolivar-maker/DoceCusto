import { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  HardDriveDownload,
  ShoppingBasket,
  SlidersHorizontal,
} from 'lucide-react';
import { BackupModal } from './components/BackupModal';
import { ExtraCostsTab } from './components/ExtraCostsTab';
import { IngredientsTab } from './components/IngredientsTab';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { PixelNexoFooter, PixelNexoHeaderCredit } from './components/PixelNexoBrand';
import { RecipesTab } from './components/RecipesTab';
import { ResultTab } from './components/ResultTab';
import { useAppStorage } from './hooks/useLocalStorage';
import { ExtraCostsConfig, Ingredient, Recipe } from './types';
import { createId } from './utils/calculations';

type TabId = 'ingredients' | 'recipes' | 'extras' | 'result';

const TABS: { id: TabId; label: string; mobileLabel: string; icon: typeof ShoppingBasket }[] = [
  { id: 'ingredients', label: 'Ingredientes', mobileLabel: 'Insumos', icon: ShoppingBasket },
  { id: 'recipes', label: 'Receitas', mobileLabel: 'Receitas', icon: BookOpen },
  { id: 'extras', label: 'Custos Extras', mobileLabel: 'Extras', icon: SlidersHorizontal },
  { id: 'result', label: 'Resultado', mobileLabel: 'Resultado', icon: BarChart3 },
];

export default function App() {
  const { data, setData, exportBackupJSON, importBackupJSON, resetToExamples } =
    useAppStorage();
  const [activeTab, setActiveTab] = useState<TabId>('recipes');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(
    () => data.recipes[0]?.id || ''
  );
  const [isBackupOpen, setIsBackupOpen] = useState(false);

  const usedInRecipesCount = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const rec of data.recipes) {
      const seen = new Set<string>();
      for (const item of rec.ingredients) {
        if (!seen.has(item.ingredientId)) {
          counts[item.ingredientId] = (counts[item.ingredientId] || 0) + 1;
          seen.add(item.ingredientId);
        }
      }
    }
    return counts;
  }, [data.recipes]);

  const handleAddIngredient = (ing: Ingredient) => {
    setData((prev) => ({
      ...prev,
      ingredients: [ing, ...prev.ingredients],
    }));
  };

  const handleUpdateIngredient = (ing: Ingredient) => {
    setData((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((item) => (item.id === ing.id ? ing : item)),
    }));
  };

  const handleDeleteIngredient = (id: string) => {
    setData((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((item) => item.id !== id),
      recipes: prev.recipes.map((rec) => ({
        ...rec,
        ingredients: rec.ingredients.filter((ri) => ri.ingredientId !== id),
      })),
    }));
  };

  const handleAddRecipe = (rec: Recipe) => {
    setData((prev) => ({
      ...prev,
      recipes: [rec, ...prev.recipes],
    }));
    setSelectedRecipeId(rec.id);
  };

  const handleUpdateRecipe = (rec: Recipe) => {
    setData((prev) => ({
      ...prev,
      recipes: prev.recipes.map((r) => (r.id === rec.id ? rec : r)),
    }));
  };

  const handleDuplicateRecipe = (rec: Recipe) => {
    const copy: Recipe = {
      ...rec,
      id: createId('rec'),
      name: `${rec.name} (Cópia)`,
      ingredients: rec.ingredients.map((i) => ({ ...i, id: createId('ri') })),
      packaging: rec.packaging.map((p) => ({ ...p, id: createId('pk') })),
      applianceUsage: rec.applianceUsage?.map((u) => ({ ...u })),
    };
    setData((prev) => ({
      ...prev,
      recipes: [copy, ...prev.recipes],
    }));
    setSelectedRecipeId(copy.id);
  };

  const handleDeleteRecipe = (id: string) => {
    setData((prev) => {
      const remaining = prev.recipes.filter((r) => r.id !== id);
      if (selectedRecipeId === id) {
        setSelectedRecipeId(remaining[0]?.id || '');
      }
      return {
        ...prev,
        recipes: remaining,
      };
    });
  };

  const handleUpdateExtraCosts = (updated: ExtraCostsConfig) => {
    setData((prev) => ({
      ...prev,
      extraCosts: updated,
    }));
  };

  const handleUpdateRecipeMargin = (recipeId: string, marginPercent: number) => {
    setData((prev) => ({
      ...prev,
      recipes: prev.recipes.map((r) =>
        r.id === recipeId ? { ...r, profitMarginPercent: marginPercent } : r
      ),
    }));
  };

  const handleOpenResult = (recipeId: string) => {
    setSelectedRecipeId(recipeId);
    setActiveTab('result');
  };

  return (
    <div className="min-h-screen bg-cream-50 text-choco-900 pb-24 md:pb-12">
      {/* Top Bar (3-zone contract) */}
      <header className="no-print sticky top-0 z-30 border-b border-choco-200 bg-cream-50/90 backdrop-blur-md">
        <div className="mx-auto flex h-[4.25rem] md:h-[4.5rem] max-w-6xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
          <div className="flex flex-col items-start justify-center shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('recipes')}
              className="font-display text-xl font-bold tracking-tight text-choco-900 whitespace-nowrap cursor-pointer leading-tight"
            >
              Custo Doce
            </button>
            <PixelNexoHeaderCredit />
          </div>

          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-6"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative min-h-[40px] px-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-choco-900'
                      : 'text-choco-500 hover:text-choco-900'
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-rose-500 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setIsBackupOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-choco-200 bg-white px-3.5 py-2 text-xs font-semibold text-choco-900 transition-colors hover:bg-cream-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HardDriveDownload className="h-4 w-4 text-choco-700" />
              <span>Backup</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'ingredients' && (
          <IngredientsTab
            ingredients={data.ingredients}
            usedInRecipesCount={usedInRecipesCount}
            onAddIngredient={handleAddIngredient}
            onUpdateIngredient={handleUpdateIngredient}
            onDeleteIngredient={handleDeleteIngredient}
          />
        )}

        {activeTab === 'recipes' && (
          <RecipesTab
            recipes={data.recipes}
            ingredients={data.ingredients}
            extraCosts={data.extraCosts}
            onAddRecipe={handleAddRecipe}
            onUpdateRecipe={handleUpdateRecipe}
            onDuplicateRecipe={handleDuplicateRecipe}
            onDeleteRecipe={handleDeleteRecipe}
            onOpenResult={handleOpenResult}
          />
        )}

        {activeTab === 'extras' && (
          <ExtraCostsTab
            extraCosts={data.extraCosts}
            onChange={handleUpdateExtraCosts}
          />
        )}

        {activeTab === 'result' && (
          <ResultTab
            recipes={data.recipes}
            ingredients={data.ingredients}
            extraCosts={data.extraCosts}
            selectedRecipeId={selectedRecipeId}
            onSelectRecipe={setSelectedRecipeId}
            onUpdateRecipeMargin={handleUpdateRecipeMargin}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Menu inferior"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-choco-200 bg-white/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center min-h-[48px] px-1 transition-colors cursor-pointer ${
                  isActive ? 'text-rose-600' : 'text-choco-500'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.9} />
                <span className="mt-1 text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {tab.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <PixelNexoFooter />

      <BackupModal
        isOpen={isBackupOpen}
        onClose={() => setIsBackupOpen(false)}
        onExportJSON={exportBackupJSON}
        onImportJSON={importBackupJSON}
        onResetExamples={resetToExamples}
      />

      <OfflineIndicator />
    </div>
  );
}
