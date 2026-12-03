import { useEffect, useState } from 'react';
import { INITIAL_APP_DATA } from '../data/seedData';
import { AppData } from '../types';

const STORAGE_KEY = 'custo_doce_data_v1';

function isValidAppData(obj: unknown): obj is AppData {
  if (!obj || typeof obj !== 'object') return false;
  const candidate = obj as Partial<AppData>;
  return (
    Array.isArray(candidate.ingredients) &&
    Array.isArray(candidate.recipes) &&
    typeof candidate.extraCosts === 'object' &&
    candidate.extraCosts !== null
  );
}

export function useAppStorage() {
  const [data, setData] = useState<AppData>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (isValidAppData(parsed)) {
          return {
            version: parsed.version || 1,
            ingredients: parsed.ingredients,
            recipes: parsed.recipes,
            extraCosts: {
              ...INITIAL_APP_DATA.extraCosts,
              ...parsed.extraCosts,
            },
          };
        }
      }
    } catch {
      // Fallback to initial seed data if storage is unavailable or corrupted
    }
    return INITIAL_APP_DATA;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [data]);

  const exportBackupJSON = (): string => {
    return JSON.stringify(data, null, 2);
  };

  const importBackupJSON = (rawJson: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(rawJson);
      if (!isValidAppData(parsed)) {
        return {
          ok: false,
          message: 'Arquivo inválido. Verifique se é um backup exportado do Custo Doce.',
        };
      }
      setData({
        version: parsed.version || 1,
        ingredients: parsed.ingredients,
        recipes: parsed.recipes,
        extraCosts: {
          ...INITIAL_APP_DATA.extraCosts,
          ...parsed.extraCosts,
        },
      });
      return {
        ok: true,
        message: `Backup importado: ${parsed.ingredients.length} insumos e ${parsed.recipes.length} receitas carregados.`,
      };
    } catch {
      return {
        ok: false,
        message: 'Não foi possível ler o arquivo JSON. Verifique se o formato está correto.',
      };
    }
  };

  const resetToExamples = () => {
    setData(INITIAL_APP_DATA);
  };

  return {
    data,
    setData,
    exportBackupJSON,
    importBackupJSON,
    resetToExamples,
  };
}
