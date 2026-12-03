import React, { useState } from 'react';
import { Car, Flame, Plus, Trash2, UserCheck, Zap } from 'lucide-react';
import { ApplianceItem, ExtraCostsConfig, OvenType, TransportMode } from '../types';
import { calculateExtraRates, createId, formatBRL, formatNumberBR } from '../utils/calculations';

interface ExtraCostsTabProps {
  extraCosts: ExtraCostsConfig;
  onChange: (updated: ExtraCostsConfig) => void;
}

export const ExtraCostsTab: React.FC<ExtraCostsTabProps> = ({ extraCosts, onChange }) => {
  const [newAppName, setNewAppName] = useState('');
  const [newAppWatts, setNewAppWatts] = useState('300');
  const [newAppMinutes, setNewAppMinutes] = useState('15');

  const rates = calculateExtraRates(extraCosts);

  const update = (patch: Partial<ExtraCostsConfig>) => {
    onChange({ ...extraCosts, ...patch });
  };

  const updateAppliance = (id: string, patch: Partial<ApplianceItem>) => {
    update({
      appliances: extraCosts.appliances.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    });
  };

  const addAppliance = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newAppName.trim();
    if (!trimmed) return;
    const watts = Math.max(0, Number(newAppWatts) || 0);
    const minutes = Math.max(0, Number(newAppMinutes) || 0);
    update({
      appliances: [
        ...extraCosts.appliances,
        {
          id: createId('app'),
          name: trimmed,
          watts,
          minutes,
          enabled: true,
        },
      ],
    });
    setNewAppName('');
    setNewAppWatts('300');
    setNewAppMinutes('15');
  };

  const removeAppliance = (id: string) => {
    update({
      appliances: extraCosts.appliances.filter((a) => a.id !== id),
    });
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-choco-900">
          Custos extras (configuração geral)
        </h1>
        <p className="mt-1 text-sm text-choco-500">
          Esses valores são aplicados automaticamente em todas as suas receitas.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Forno: Gás ou Elétrico */}
        <article className="rounded-3xl border border-choco-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-choco-900">
                {extraCosts.ovenType === 'gas' ? (
                  <Flame className="h-5 w-5" />
                ) : (
                  <Zap className="h-5 w-5" />
                )}
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-choco-900">
                  Forno / Fogão
                </h2>
                <p className="text-xs text-choco-500">
                  Calculado pelo tempo de forno de cada receita
                </p>
              </div>
            </div>
            <span className="font-mono text-sm font-semibold text-rose-600 tabular-nums">
              {formatBRL(rates.ovenHourlyCost)} / h
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-1 rounded-2xl border border-choco-200 bg-cream-50 p-1">
            {(
              [
                { id: 'gas', label: 'Forno a Gás' },
                { id: 'electric', label: 'Forno Elétrico' },
              ] as { id: OvenType; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => update({ ovenType: opt.id })}
                className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  extraCosts.ovenType === opt.id
                    ? 'bg-white text-choco-900 shadow-xs'
                    : 'text-choco-500 hover:text-choco-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {extraCosts.ovenType === 'gas' ? (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                  Preço do botijão (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={extraCosts.gasCylinderPrice}
                  onChange={(e) =>
                    update({ gasCylinderPrice: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                  Peso do botijão (kg)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.1"
                  value={extraCosts.gasCylinderWeightKg}
                  onChange={(e) =>
                    update({
                      gasCylinderWeightKg: Math.max(0.1, Number(e.target.value) || 13),
                    })
                  }
                  className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                  Consumo (kg/hora)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={extraCosts.gasConsumptionKgPerHour}
                  onChange={(e) =>
                    update({
                      gasConsumptionKgPerHour: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                  Potência do forno (Watts)
                </label>
                <input
                  type="number"
                  step="50"
                  min="0"
                  value={extraCosts.electricOvenWatts}
                  onChange={(e) =>
                    update({ electricOvenWatts: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                  Preço do kWh (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={extraCosts.kwhPrice}
                  onChange={(e) =>
                    update({ kwhPrice: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Tarifa kWh visível também quando forno é a gás, para os outros aparelhos */}
          {extraCosts.ovenType === 'gas' && (
            <div className="mt-4 border-t border-cream-200 pt-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-choco-800">
                  Tarifa de energia elétrica (R$ / kWh)
                </p>
                <p className="text-xs text-choco-500">
                  Usada para calcular batedeira, liquidificador e geladeira.
                </p>
              </div>
              <input
                type="number"
                step="0.01"
                min="0"
                value={extraCosts.kwhPrice}
                onChange={(e) =>
                  update({ kwhPrice: Math.max(0, Number(e.target.value) || 0) })
                }
                aria-label="Preço do kWh em reais"
                className="w-28 min-h-[44px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
              />
            </div>
          )}
        </article>

        {/* Mão de obra opcional */}
        <article className="rounded-3xl border border-choco-200 bg-white p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-choco-900">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-choco-900">
                    Mão de obra (opcional)
                  </h2>
                  <p className="text-xs text-choco-500">
                    Valor da hora × tempo de preparo de cada receita
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={extraCosts.laborEnabled}
                onClick={() => update({ laborEnabled: !extraCosts.laborEnabled })}
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  extraCosts.laborEnabled ? 'bg-choco-800' : 'bg-choco-200'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                    extraCosts.laborEnabled ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="mt-5">
              <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                Quanto vale sua hora de trabalho? (R$ / hora)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                disabled={!extraCosts.laborEnabled}
                value={extraCosts.laborHourlyRate}
                onChange={(e) =>
                  update({ laborHourlyRate: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full min-h-[48px] rounded-xl border border-choco-200 bg-cream-50 px-4 font-mono text-base font-semibold text-choco-900 tabular-nums disabled:opacity-50 focus:border-choco-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-cream-50 p-4 text-xs text-choco-700 leading-relaxed">
            {extraCosts.laborEnabled ? (
              <span>
                Com <strong>{formatBRL(extraCosts.laborHourlyRate)}/h</strong>, uma receita com{' '}
                <strong>30 min</strong> de preparo inclui{' '}
                <strong className="font-mono text-choco-900">
                  {formatBRL(extraCosts.laborHourlyRate * 0.5)}
                </strong>{' '}
                de mão de obra.
              </span>
            ) : (
              <span>
                Mão de obra desativada. O custo de trabalho aparecerá zerado no resultado e
                você pode reativar quando quiser.
              </span>
            )}
          </div>
        </article>

        {/* Outros aparelhos */}
        <article className="rounded-3xl border border-choco-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-choco-900">
                Outros aparelhos elétricos
              </h2>
              <p className="text-xs text-choco-500">
                Batedeira, liquidificador, geladeira e outros equipamentos por receita
              </p>
            </div>
            <span className="font-mono text-sm font-semibold text-rose-600 tabular-nums">
              {formatBRL(rates.appliancesCostPerBatch)} / receita
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {extraCosts.appliances.map((app) => {
              const appCost =
                app.enabled && app.watts > 0 && app.minutes > 0
                  ? (app.watts / 1000) * (app.minutes / 60) * extraCosts.kwhPrice
                  : 0;
              return (
                <div
                  key={app.id}
                  className="rounded-2xl border border-choco-200 bg-cream-50 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2.5 cursor-pointer min-h-[36px]">
                      <input
                        type="checkbox"
                        checked={app.enabled}
                        onChange={(e) =>
                          updateAppliance(app.id, { enabled: e.target.checked })
                        }
                        className="h-5 w-5 rounded accent-choco-800 cursor-pointer"
                      />
                      <span className="text-sm font-semibold text-choco-900">
                        {app.name}
                      </span>
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-choco-800 tabular-nums">
                        {formatBRL(appCost)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeAppliance(app.id)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        aria-label={`Remover ${app.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-choco-500 mb-1">
                        Potência (Watts)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="10"
                        value={app.watts}
                        onChange={(e) =>
                          updateAppliance(app.id, {
                            watts: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full min-h-[42px] rounded-xl border border-choco-200 bg-white px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-choco-500 mb-1">
                        Tempo de uso (minutos)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={app.minutes}
                        onChange={(e) =>
                          updateAppliance(app.id, {
                            minutes: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full min-h-[42px] rounded-xl border border-choco-200 bg-white px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={addAppliance} className="mt-4 border-t border-cream-200 pt-4">
            <p className="text-xs font-semibold text-choco-800 mb-2">
              Adicionar outro aparelho
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <input
                type="text"
                value={newAppName}
                onChange={(e) => setNewAppName(e.target.value)}
                placeholder="Nome (ex.: Processador)"
                className="sm:col-span-5 min-h-[44px] rounded-xl border border-choco-200 bg-cream-50 px-3 text-sm text-choco-900 focus:border-choco-500 focus:outline-none"
              />
              <input
                type="number"
                min="0"
                value={newAppWatts}
                onChange={(e) => setNewAppWatts(e.target.value)}
                placeholder="Watts"
                aria-label="Potência em watts"
                className="sm:col-span-3 min-h-[44px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
              />
              <input
                type="number"
                min="0"
                value={newAppMinutes}
                onChange={(e) => setNewAppMinutes(e.target.value)}
                placeholder="Min"
                aria-label="Minutos de uso"
                className="sm:col-span-2 min-h-[44px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
              />
              <button
                type="submit"
                className="sm:col-span-2 min-h-[44px] flex items-center justify-center rounded-xl bg-rose-100 text-choco-900 hover:bg-rose-200 cursor-pointer"
                aria-label="Adicionar aparelho"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
          </form>
        </article>

        {/* Deslocamento e frete */}
        <article className="rounded-3xl border border-choco-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-choco-900">
                <Car className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-choco-900">
                  Deslocamento e frete
                </h2>
                <p className="text-xs text-choco-500">
                  Custo para ir comprar insumos ou frete de entrega
                </p>
              </div>
            </div>
            <span className="font-mono text-sm font-semibold text-rose-600 tabular-nums">
              {formatBRL(rates.transportCostPerRecipe)} / receita
            </span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-1 rounded-2xl border border-choco-200 bg-cream-50 p-1">
            {(
              [
                { id: 'none', label: 'Sem desloc.' },
                { id: 'fixed', label: 'Valor fixo' },
                { id: 'km', label: 'Por km' },
              ] as { id: TransportMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => update({ transportMode: m.id })}
                className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  extraCosts.transportMode === m.id
                    ? 'bg-white text-choco-900 shadow-xs'
                    : 'text-choco-500 hover:text-choco-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {extraCosts.transportMode === 'fixed' && (
            <div className="mt-4">
              <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                Valor fixo por ida às compras (R$)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={extraCosts.transportFixedCost}
                onChange={(e) =>
                  update({ transportFixedCost: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
              />
            </div>
          )}

          {extraCosts.transportMode === 'km' && (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                  Km rodados (ida/volta)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={extraCosts.transportDistanceKm}
                  onChange={(e) =>
                    update({
                      transportDistanceKm: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                  Consumo (km/litro)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.1"
                  value={extraCosts.vehicleConsumptionKmPerLiter}
                  onChange={(e) =>
                    update({
                      vehicleConsumptionKmPerLiter: Math.max(
                        0.1,
                        Number(e.target.value) || 10
                      ),
                    })
                  }
                  className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                  Combustível (R$/L)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={extraCosts.fuelPricePerLiter}
                  onChange={(e) =>
                    update({
                      fuelPricePerLiter: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                Frete / entrega recebida em casa (R$)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={extraCosts.shippingFee}
                onChange={(e) =>
                  update({ shippingFee: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-choco-800 mb-1.5">
                Dividir entre quantas receitas da compra?
              </label>
              <input
                type="number"
                step="1"
                min="1"
                value={extraCosts.divideTransportByRecipes}
                onChange={(e) =>
                  update({
                    divideTransportByRecipes: Math.max(
                      1,
                      Math.round(Number(e.target.value) || 1)
                    ),
                  })
                }
                className="w-full min-h-[46px] rounded-xl border border-choco-200 bg-cream-50 px-3 font-mono text-sm text-choco-900 tabular-nums focus:border-choco-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-cream-50 p-4 text-xs text-choco-700 leading-relaxed">
            Total da compra/frete:{' '}
            <strong className="font-mono text-choco-900">
              {formatBRL(rates.totalTransportAndShipping)}
            </strong>{' '}
            ÷ <strong>{formatNumberBR(extraCosts.divideTransportByRecipes, 0)}</strong>{' '}
            {extraCosts.divideTransportByRecipes === 1 ? 'receita' : 'receitas'} ={' '}
            <strong className="font-mono text-rose-600">
              {formatBRL(rates.transportCostPerRecipe)} por receita
            </strong>
            .
          </div>
        </article>
      </div>
    </section>
  );
};
