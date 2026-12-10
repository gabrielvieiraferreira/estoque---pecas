import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { prisma } from '../../lib/prisma';

export const dynamic = 'force-dynamic';

export default async function FiadoPage() {
  async function marcarComoPago(formData: FormData) {
    'use server';

    const saleId = String(formData.get('saleId'));

    await prisma.sale.update({
      where: { id: saleId },
      data: {
        paid: true,
        paidAt: new Date(),
      },
    });

    revalidatePath('/fiado');
    revalidatePath('/vendas');
    revalidatePath('/');
  }

  const vendasFiado = await prisma.sale.findMany({
    where: {
      paymentMethod: 'ON_CREDIT',
      status: 'COMPLETED',
    },
    include: {
      items: {
        include: { part: true },
      },
    },
    orderBy: [
      { paid: 'asc' }, // Pendentes primeiro
      { createdAt: 'desc' },
    ],
  });

  const formatarMoeda = (valor: unknown) =>
    Number(valor).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });

  const pendentes = vendasFiado.filter((v) => !v.paid);
  const totalAReceber = pendentes.reduce(
    (acc, v) => acc + Number(v.totalAmount),
    0
  );

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <div className="max-w-5xl mx-auto">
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
              <h1 className="text-2xl font-bold text-slate-900">
                Contas a Receber (Fiado)
              </h1>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              {pendentes.length}{' '}
              {pendentes.length === 1 ? 'conta pendente' : 'contas pendentes'} • Total a receber:{' '}
              <strong className="text-amber-700">{formatarMoeda(totalAReceber)}</strong>
            </p>
          </div>

          <Link
            href="/vendas/nova"
            className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
          >
            + Nova Venda
          </Link>
        </div>

        {/* Lista */}
        {vendasFiado.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-slate-600 font-medium mb-1">
              Nenhuma venda marcada como Fiado / A Prazo.
            </p>
            <p className="text-sm text-slate-400">
              Quando uma venda for feita com pagamento "Fiado / A Prazo", ela aparecerá aqui.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {vendasFiado.map((venda) => {
              const dataVenda = new Date(venda.createdAt).toLocaleDateString('pt-BR');
              const dataPagamento = venda.paidAt
                ? new Date(venda.paidAt).toLocaleDateString('pt-BR')
                : null;

              const telefoneLimpo = (venda.customerPhone || '').replace(/\D/g, '');
              const telefoneComDDI =
                telefoneLimpo.length >= 10 && !telefoneLimpo.startsWith('55')
                  ? `55${telefoneLimpo}`
                  : telefoneLimpo;

              const msgCobranca = `Olá${venda.customerName ? ` ${venda.customerName}` : ''}, passando para lembrar do recibo #${String(venda.receiptNumber).padStart(5, '0')} no valor de ${formatarMoeda(venda.totalAmount)} referente às peças retiradas no galpão.`;
              const linkWhatsApp = telefoneComDDI
                ? `https://wa.me/${telefoneComDDI}?text=${encodeURIComponent(msgCobranca)}`
                : null;

              return (
                <div
                  key={venda.id}
                  className={`rounded-xl border p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    venda.paid
                      ? 'border-slate-200 bg-white opacity-75'
                      : 'border-amber-300 bg-amber-50/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-bold bg-slate-900 text-white px-2 py-0.5 rounded">
                        Recibo #{String(venda.receiptNumber).padStart(5, '0')}
                      </span>
                      {venda.paid ? (
                        <span className="text-xs font-bold bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full">
                          PAGO em {dataPagamento}
                        </span>
                      ) : (
                        <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                          PENDENTE
                        </span>
                      )}
                      <span className="text-xs text-slate-500">Venda em {dataVenda}</span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900">
                      {venda.customerName || 'Cliente não informado'}
                    </h2>
                    {venda.customerPhone && (
                      <p className="text-xs text-slate-600">{venda.customerPhone}</p>
                    )}
                    <p className="text-xs text-slate-500 mt-1">
                      Itens: {venda.items.map((i) => `${i.quantity}x ${i.part.name}`).join(', ')}
                    </p>
                  </div>

                  <div className="flex flex-col sm:items-end gap-2">
                    <span
                      className={`text-xl font-extrabold ${
                        venda.paid ? 'text-slate-600' : 'text-amber-700'
                      }`}
                    >
                      {formatarMoeda(venda.totalAmount)}
                    </span>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/vendas/${venda.id}/recibo`}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Ver Recibo
                      </Link>

                      {!venda.paid && linkWhatsApp && (
                        <a
                          href={linkWhatsApp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                        >
                          Cobrar WhatsApp
                        </a>
                      )}

                      {!venda.paid && (
                        <form action={marcarComoPago}>
                          <input type="hidden" name="saleId" value={venda.id} />
                          <button
                            type="submit"
                            className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            Marcar como Pago
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}