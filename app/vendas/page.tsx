import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { prisma } from '../../lib/prisma';
import { getSession } from '../../lib/auth';

export const dynamic = 'force-dynamic';

const LABELS_PAGAMENTO: Record<string, string> = {
  PIX: 'PIX',
  CASH: 'Dinheiro',
  CARD: 'Cartão',
  ON_CREDIT: 'Fiado / A Prazo',
};

export default async function HistoricoVendasPage() {
  async function cancelarVenda(formData: FormData) {
    'use server';

    const saleId = String(formData.get('saleId'));
    const sessao = await getSession();
    if (!sessao) return;

    await prisma.$transaction(async (tx) => {
      const venda = await tx.sale.findUnique({
        where: { id: saleId },
        include: { items: true },
      });

      if (!venda || venda.status === 'CANCELED') return;

      // Devolve cada peça ao estoque e registra movimentação de entrada
      for (const item of venda.items) {
        await tx.part.update({
          where: { id: item.partId },
          data: { currentStock: { increment: item.quantity } },
        });

        await tx.stockMovement.create({
          data: {
            type: 'IN',
            quantity: item.quantity,
            reason: `Estorno Recibo #${String(venda.receiptNumber).padStart(5, '0')}`,
            partId: item.partId,
            userId: sessao.id,
          },
        });
      }

      await tx.sale.update({
        where: { id: saleId },
        data: { status: 'CANCELED' },
      });
    });

    revalidatePath('/vendas');
    revalidatePath('/pecas');
    revalidatePath('/fiado');
    revalidatePath('/');
  }

  const vendas = await prisma.sale.findMany({
    include: {
      items: {
        include: { part: true },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  const formatarMoeda = (valor: unknown) =>
    Number(valor).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });

  const faturamentoTotal = vendas
    .filter((v) => v.status === 'COMPLETED')
    .reduce((acc, v) => acc + Number(v.totalAmount), 0);

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <div className="max-w-6xl mx-auto">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="text-sm font-medium text-slate-500 hover:text-slate-800"
              >
                ← Início
              </Link>
              <span className="text-slate-300">|</span>
              <h1 className="text-2xl font-bold text-slate-900">Histórico de Vendas</h1>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              {vendas.filter((v) => v.status === 'COMPLETED').length} vendas ativas • Total acumulado:{' '}
              <strong className="text-emerald-700">{formatarMoeda(faturamentoTotal)}</strong>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/fiado"
              className="inline-flex items-center justify-center rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 hover:bg-amber-100 transition"
            >
              Contas a Receber (Fiado)
            </Link>
            <Link
              href="/vendas/nova"
              className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
            >
              + Nova Venda / Recibo
            </Link>
          </div>
        </div>

        {/* Estado Vazio */}
        {vendas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-slate-600 font-medium mb-2">Nenhuma venda registrada ainda.</p>
            <p className="text-sm text-slate-400">
              Clique em "+ Nova Venda / Recibo" para registrar a primeira saída.
            </p>
          </div>
        ) : (
          <>
            {/* VISÃO CELULAR / TABLET */}
            <div className="grid grid-cols-1 gap-4 md:hidden">
              {vendas.map((venda) => {
                const cancelada = venda.status === 'CANCELED';
                const dataFormatada = new Date(venda.createdAt).toLocaleString('pt-BR', {
                  dateStyle: 'short',
                  timeStyle: 'short',
                });

                return (
                  <div
                    key={venda.id}
                    className={`rounded-xl border p-4 shadow-sm ${
                      cancelada
                        ? 'border-red-200 bg-red-50/40 opacity-75'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <span className="font-mono text-xs font-bold bg-slate-900 text-white px-2 py-0.5 rounded">
                          Recibo #{String(venda.receiptNumber).padStart(5, '0')}
                        </span>
                        {cancelada && (
                          <span className="ml-2 text-xs font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded">
                            CANCELADA
                          </span>
                        )}
                        <p className="text-xs text-slate-500 mt-1">{dataFormatada}</p>
                      </div>

                      <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
                        {LABELS_PAGAMENTO[venda.paymentMethod] || venda.paymentMethod}
                      </span>
                    </div>

                    <p className="font-semibold text-slate-900">
                      {venda.customerName || 'Consumidor / Balcão'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {venda.items.map((i) => `${i.quantity}x ${i.part.name}`).join(', ')}
                    </p>

                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span
                        className={`text-lg font-bold ${
                          cancelada ? 'line-through text-slate-400' : 'text-emerald-700'
                        }`}
                      >
                        {formatarMoeda(venda.totalAmount)}
                      </span>
                      <div className="flex gap-2">
                        <Link
                          href={`/vendas/${venda.id}/recibo`}
                          className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                        >
                          Recibo
                        </Link>
                        {!cancelada && (
                          <form action={cancelarVenda}>
                            <input type="hidden" name="saleId" value={venda.id} />
                            <button
                              type="submit"
                              className="rounded-lg bg-red-50 border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              Cancelar
                            </button>
                          </form>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* VISÃO COMPUTADOR */}
            <div className="hidden md:block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-100 text-xs uppercase text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">Recibo</th>
                    <th className="py-3.5 px-4">Data / Hora</th>
                    <th className="py-3.5 px-4">Cliente</th>
                    <th className="py-3.5 px-4">Peças Vendidas</th>
                    <th className="py-3.5 px-4">Pagamento</th>
                    <th className="py-3.5 px-4 text-right">Total</th>
                    <th className="py-3.5 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {vendas.map((venda) => {
                    const cancelada = venda.status === 'CANCELED';
                    const dataFormatada = new Date(venda.createdAt).toLocaleString('pt-BR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    });

                    return (
                      <tr
                        key={venda.id}
                        className={cancelada ? 'bg-red-50/30 text-slate-400' : 'hover:bg-slate-50'}
                      >
                        <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-900">
                          #{String(venda.receiptNumber).padStart(5, '0')}
                          {cancelada && (
                            <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-[10px] text-red-700">
                              CANCELADA
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs">{dataFormatada}</td>
                        <td className="py-3.5 px-4 font-medium text-slate-900">
                          {venda.customerName || 'Consumidor / Balcão'}
                        </td>
                        <td className="py-3.5 px-4 text-xs max-w-xs truncate">
                          {venda.items.map((i) => `${i.quantity}x ${i.part.name}`).join(', ')}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
                            {LABELS_PAGAMENTO[venda.paymentMethod] || venda.paymentMethod}
                          </span>
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right font-bold ${
                            cancelada ? 'line-through text-slate-400' : 'text-emerald-700'
                          }`}
                        >
                          {formatarMoeda(venda.totalAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-3">
                            <Link
                              href={`/vendas/${venda.id}/recibo`}
                              className="text-sm font-semibold text-blue-600 hover:underline"
                            >
                              Recibo
                            </Link>
                            {!cancelada && (
                              <form action={cancelarVenda}>
                                <input type="hidden" name="saleId" value={venda.id} />
                                <button
                                  type="submit"
                                  className="text-xs font-semibold text-red-600 hover:underline"
                                >
                                  Cancelar
                                </button>
                              </form>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </main>
  );
}