'use client';

import { useState } from 'react';
import Link from 'next/link';
import { finalizarVenda } from '../actions';
import { PaymentMethod } from '../../generated/prisma/client';

interface PecaDisponivel {
  id: string;
  sku: string;
  name: string;
  brand: string | null;
  location: string | null;
  salePrice: number;
  currentStock: number;
}

interface ItemCarrinho {
  partId: string;
  sku: string;
  name: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
}

export default function VendaForm({ pecas }: { pecas: PecaDisponivel[] }) {
  const [busca, setBusca] = useState('');
  const [carrinho, setCarrinho] = useState<ItemCarrinho[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PIX');
  const [discount, setDiscount] = useState('0');
  const [notes, setNotes] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  const formatarMoeda = (valor: number) =>
    valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const pecasFiltradas = pecas.filter((p) => {
    const termo = busca.toLowerCase().trim();
    if (!termo) return true;
    return (
      p.name.toLowerCase().includes(termo) ||
      p.sku.toLowerCase().includes(termo) ||
      (p.brand && p.brand.toLowerCase().includes(termo))
    );
  });

  function adicionarAoCarrinho(peca: PecaDisponivel) {
    setErro('');
    setCarrinho((atual) => {
      const existente = atual.find((item) => item.partId === peca.id);
      if (existente) {
        if (existente.quantity >= peca.currentStock) {
          setErro(`Estoque máximo atingido para "${peca.name}" (${peca.currentStock} un).`);
          return atual;
        }
        return atual.map((item) =>
          item.partId === peca.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...atual,
        {
          partId: peca.id,
          sku: peca.sku,
          name: peca.name,
          unitPrice: peca.salePrice,
          quantity: 1,
          maxStock: peca.currentStock,
        },
      ];
    });
  }

  function alterarQuantidade(partId: string, delta: number) {
    setErro('');
    setCarrinho((atual) =>
      atual
        .map((item) => {
          if (item.partId !== partId) return item;
          const novaQtd = item.quantity + delta;
          if (novaQtd > item.maxStock) {
            setErro(`Estoque máximo disponível: ${item.maxStock} un.`);
            return item;
          }
          return { ...item, quantity: novaQtd };
        })
        .filter((item) => item.quantity > 0)
    );
  }

  const subtotal = carrinho.reduce(
    (acc, item) => acc + item.unitPrice * item.quantity,
    0
  );
  const descontoNumerico = Math.max(0, parseFloat(discount.replace(',', '.')) || 0);
  const totalFinal = Math.max(0, subtotal - descontoNumerico);

  async function handleFinalizar(e: React.FormEvent) {
    e.preventDefault();
    if (carrinho.length === 0) {
      setErro('Selecione pelo menos uma peça antes de gerar o recibo.');
      return;
    }

    setEnviando(true);
    setErro('');

    try {
      await finalizarVenda({
        customerName,
        customerPhone,
        paymentMethod,
        discount: descontoNumerico,
        notes,
        items: carrinho.map((item) => ({
          partId: item.partId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      });
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : 'Erro ao registrar venda.');
      setEnviando(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* COLUNA ESQUERDA: SELEÇÃO DE PEÇAS */}
      <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-3">1. Selecionar Peças</h2>

        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Filtrar peça por nome, SKU ou marca..."
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm mb-4 focus:border-blue-500 focus:outline-none"
        />

        <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
          {pecasFiltradas.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Nenhuma peça com estoque disponível encontrada.
            </p>
          ) : (
            pecasFiltradas.map((peca) => (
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
                    {peca.brand || 'Sem marca'} • Estoque: <strong>{peca.currentStock} un</strong>
                    {peca.location ? ` • Local: ${peca.location}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-bold text-sm text-slate-900">
                    {formatarMoeda(peca.salePrice)}
                  </span>
                  <button
                    type="button"
                    onClick={() => adicionarAoCarrinho(peca)}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    + Adicionar
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* COLUNA DIREITA: CARRINHO E DADOS DO RECIBO */}
      <form
        onSubmit={handleFinalizar}
        className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between"
      >
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-3">2. Resumo e Recibo</h2>

          {erro && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-xs font-medium text-red-700">
              {erro}
            </div>
          )}

          {/* Lista do carrinho */}
          <div className="mb-4 border-b border-slate-200 pb-4">
            {carrinho.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center border border-dashed border-slate-200 rounded-lg">
                Nenhuma peça adicionada ainda.
              </p>
            ) : (
              <div className="space-y-2.5">
                {carrinho.map((item) => (
                  <div
                    key={item.partId}
                    className="flex items-center justify-between gap-2 text-sm bg-slate-50 p-2.5 rounded-lg"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 truncate">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {formatarMoeda(item.unitPrice)} cada
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => alterarQuantidade(item.partId, -1)}
                        className="h-7 w-7 rounded border border-slate-300 bg-white font-bold text-slate-700 hover:bg-slate-100"
                      >
                        -
                      </button>
                      <span className="w-7 text-center font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => alterarQuantidade(item.partId, 1)}
                        className="h-7 w-7 rounded border border-slate-300 bg-white font-bold text-slate-700 hover:bg-slate-100"
                      >
                        +
                      </button>
                    </div>

                    <div className="w-20 text-right font-bold text-slate-900">
                      {formatarMoeda(item.unitPrice * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Dados do Cliente e Pagamento */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome do Cliente (Opcional)
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: João Mecânico"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Telefone / WhatsApp
                </label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="(62) 99999-9999"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Forma de Pagamento
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="PIX">PIX</option>
                  <option value="CASH">Dinheiro</option>
                  <option value="CARD">Cartão (Débito/Crédito)</option>
                  <option value="ON_CREDIT">Fiado / A Prazo</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Desconto (R$)
                </label>
                <input
                  type="text"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Observações no Recibo
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Garantia de 90 dias, placa do veículo..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Totais e Botão Finalizar */}
        <div className="mt-6 pt-4 border-t border-slate-200">
          <div className="flex justify-between text-sm text-slate-600 mb-1">
            <span>Subtotal:</span>
            <span>{formatarMoeda(subtotal)}</span>
          </div>
          {descontoNumerico > 0 && (
            <div className="flex justify-between text-sm text-emerald-600 mb-1">
              <span>Desconto:</span>
              <span>- {formatarMoeda(descontoNumerico)}</span>
            </div>
          )}
          <div className="flex justify-between text-xl font-bold text-slate-900 mb-4">
            <span>Total a Pagar:</span>
            <span>{formatarMoeda(totalFinal)}</span>
          </div>

          <div className="flex gap-3">
            <Link
              href="/pecas"
              className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={enviando || carrinho.length === 0}
              className="flex-1 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              {enviando ? 'Gerando Recibo...' : 'Finalizar Venda e Gerar Recibo'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}