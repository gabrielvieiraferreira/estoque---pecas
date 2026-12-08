'use client';

import { useState } from 'react';
import Link from 'next/link';
import { registrarEntradaEstoque } from './actions';

interface PecaItem {
  id: string;
  sku: string;
  name: string;
  brand: string | null;
  costPrice: number;
  currentStock: number;
}

interface LinhaEntrada {
  partId: string;
  sku: string;
  name: string;
  quantity: number;
  newCostPrice: string;
}

export default function EntradaForm({
  pecas,
  isAdmin,
}: {
  pecas: PecaItem[];
  isAdmin: boolean;
}) {
  const [busca, setBusca] = useState('');
  const [fornecedor, setFornecedor] = useState('');
  const [lista, setLista] = useState<LinhaEntrada[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const pecasFiltradas = pecas.filter((p) => {
    const termo = busca.toLowerCase().trim();
    if (!termo) return true;
    return (
      p.name.toLowerCase().includes(termo) ||
      p.sku.toLowerCase().includes(termo) ||
      (p.brand && p.brand.toLowerCase().includes(termo))
    );
  });

  function adicionarPeca(peca: PecaItem) {
    setErro('');
    setLista((atual) => {
      const existe = atual.find((i) => i.partId === peca.id);
      if (existe) {
        return atual.map((i) =>
          i.partId === peca.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...atual,
        {
          partId: peca.id,
          sku: peca.sku,
          name: peca.name,
          quantity: 1,
          newCostPrice: String(peca.costPrice).replace('.', ','),
        },
      ];
    });
  }

  function atualizarQtd(partId: string, novaQtd: number) {
    if (novaQtd <= 0) {
      setLista((atual) => atual.filter((i) => i.partId !== partId));
      return;
    }
    setLista((atual) =>
      atual.map((i) => (i.partId === partId ? { ...i, quantity: novaQtd } : i))
    );
  }

  function atualizarCusto(partId: string, valor: string) {
    setLista((atual) =>
      atual.map((i) => (i.partId === partId ? { ...i, newCostPrice: valor } : i))
    );
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    if (lista.length === 0) {
      setErro('Selecione pelo menos uma peça para registrar a entrada.');
      return;
    }

    setSalvando(true);
    setErro('');

    try {
      await registrarEntradaEstoque({
        fornecedor,
        items: lista.map((i) => ({
          partId: i.partId,
          quantity: i.quantity,
          newCostPrice: isAdmin
            ? parseFloat(i.newCostPrice.replace(',', '.')) || 0
            : 0,
        })),
      });
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : 'Erro ao registrar entrada.');
      setSalvando(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Esquerda: Catálogo para selecionar */}
      <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-3">
          1. Escolher Peças Recebidas
        </h2>

        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, SKU ou marca..."
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm mb-4 focus:border-blue-500 focus:outline-none"
        />

        <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
          {pecasFiltradas.map((peca) => (
            <div
              key={peca.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                    {peca.sku}
                  </span>
                  <span className="font-semibold text-sm text-slate-900">
                    {peca.name}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {peca.brand || 'Sem marca'} • Atual: <strong>{peca.currentStock} un</strong>
                </p>
              </div>

              <button
                type="button"
                onClick={() => adicionarPeca(peca)}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                + Incluir
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Direita: Lista de entrada */}
      <form
        onSubmit={handleSalvar}
        className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between"
      >
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-3">
            2. Conferência da Entrada
          </h2>

          {erro && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-xs font-medium text-red-700">
              {erro}
            </div>
          )}

          <div className="mb-4">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Fornecedor / Nota Fiscal (Opcional)
            </label>
            <input
              type="text"
              value={fornecedor}
              onChange={(e) => setFornecedor(e.target.value)}
              placeholder="Ex: Distribuidora Bosch - NF 1234"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {lista.length === 0 ? (
            <p className="text-sm text-slate-400 py-10 text-center border border-dashed border-slate-200 rounded-lg">
              Nenhuma peça adicionada à lista de entrada ainda.
            </p>
          ) : (
            <div className="space-y-3">
              {lista.map((item) => (
                <div
                  key={item.partId}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm text-slate-900 truncate">
                      {item.name}
                    </p>
                    <p className="text-xs font-mono text-slate-500">{item.sku}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div>
                      <label className="block text-[10px] uppercase text-slate-500">
                        Qtd Chegou
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) =>
                          atualizarQtd(item.partId, parseInt(e.target.value, 10) || 0)
                        }
                        className="w-16 rounded border border-slate-300 bg-white px-2 py-1 text-sm font-bold text-center"
                      />
                    </div>

                    {isAdmin && (
                      <div>
                        <label className="block text-[10px] uppercase text-slate-500">
                          Custo Unit. (R$)
                        </label>
                        <input
                          type="text"
                          value={item.newCostPrice}
                          onChange={(e) => atualizarCusto(item.partId, e.target.value)}
                          className="w-24 rounded border border-slate-300 bg-white px-2 py-1 text-sm text-right"
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => atualizarQtd(item.partId, 0)}
                      className="text-xs font-bold text-red-600 hover:underline pt-3"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-slate-200 flex gap-3">
          <Link
            href="/pecas"
            className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={salvando || lista.length === 0}
            className="flex-1 rounded-lg bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
          >
            {salvando ? 'Salvando Entrada...' : 'Confirmar Entrada no Estoque'}
          </button>
        </div>
      </form>
    </div>
  );
}