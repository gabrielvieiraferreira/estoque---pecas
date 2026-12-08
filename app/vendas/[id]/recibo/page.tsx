import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '../../../../lib/prisma';
import PrintButton from './PrintButton';

interface ReciboPageProps {
  params: Promise<{ id: string }>;
}

const LABELS_PAGAMENTO: Record<string, string> = {
  PIX: 'PIX',
  CASH: 'Dinheiro',
  CARD: 'Cartão',
  ON_CREDIT: 'Fiado / A Prazo',
};

export default async function ReciboPage({ params }: ReciboPageProps) {
  const { id } = await params;

  const venda = await prisma.sale.findUnique({
    where: { id },
    include: {
      items: {
        include: { part: true },
      },
    },
  });

  if (!venda) {
    notFound();
  }

  const formatarMoeda = (valor: unknown) =>
    Number(valor).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });

  const dataFormatada = new Date(venda.createdAt).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });

  const subtotal = venda.items.reduce(
    (acc, item) => acc + Number(item.subtotal),
    0
  );

  // Monta mensagem pronta para WhatsApp
  const numeroRecibo = String(venda.receiptNumber).padStart(5, '0');
  const linhasItens = venda.items
    .map(
      (i) =>
        `• ${i.quantity}x ${i.part.name} (${formatarMoeda(i.unitPrice)}) = ${formatarMoeda(i.subtotal)}`
    )
    .join('\n');

  const textoWhatsApp = [
    `*RECIBO DE PEÇAS #${numeroRecibo}*`,
    `Data: ${dataFormatada}`,
    venda.customerName ? `Cliente: ${venda.customerName}` : '',
    '',
    '*Itens:*',
    linhasItens,
    '',
    Number(venda.discount) > 0 ? `Desconto: -${formatarMoeda(venda.discount)}` : '',
    `*TOTAL: ${formatarMoeda(venda.totalAmount)}*`,
    `Pagamento: ${LABELS_PAGAMENTO[venda.paymentMethod] || venda.paymentMethod}`,
    venda.notes ? `Obs: ${venda.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const telefoneLimpo = (venda.customerPhone || '').replace(/\D/g, '');
  const telefoneComDDI =
    telefoneLimpo.length >= 10 && !telefoneLimpo.startsWith('55')
      ? `55${telefoneLimpo}`
      : telefoneLimpo;

  const linkWhatsApp = telefoneComDDI
    ? `https://wa.me/${telefoneComDDI}?text=${encodeURIComponent(textoWhatsApp)}`
    : `https://wa.me/?text=${encodeURIComponent(textoWhatsApp)}`;

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-8 text-slate-900">
      {/* Barra de ações */}
      <div className="max-w-2xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/pecas"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          ← Voltar ao Estoque
        </Link>

        <div className="flex flex-wrap gap-2">
          <a
            href={linkWhatsApp}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
          >
            Enviar no WhatsApp
          </a>
          <Link
            href="/vendas/nova"
            className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            + Nova Venda
          </Link>
          <PrintButton />
        </div>
      </div>

      {/* Folha do Recibo */}
      <div className="max-w-2xl mx-auto bg-white rounded-xl border border-slate-200 p-6 md:p-10 shadow-sm print:shadow-none print:border-none print:p-0">
        {venda.status === 'CANCELED' && (
          <div className="mb-4 rounded-lg bg-red-100 border border-red-300 p-3 text-center text-sm font-extrabold text-red-800 uppercase">
            Recibo Cancelado / Estornado
          </div>
        )}

        <div className="border-b-2 border-slate-800 pb-4 mb-6 flex justify-between items-start">
          <div>
            <h1 className="text-xl font-extrabold uppercase tracking-wide text-slate-900">
              Recibo de Peças
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Comprovante de Venda / Retirada no Galpão
            </p>
          </div>

          <div className="text-right">
            <span className="inline-block bg-slate-900 text-white font-mono text-sm font-bold px-3 py-1 rounded">
              Nº {numeroRecibo}
            </span>
            <p className="text-xs text-slate-500 mt-1">{dataFormatada}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-lg p-4 mb-6 text-sm">
          <div>
            <p className="text-xs text-slate-500 uppercase">Cliente</p>
            <p className="font-semibold text-slate-900">
              {venda.customerName || 'Consumidor / Balcão'}
            </p>
            {venda.customerPhone && (
              <p className="text-xs text-slate-600">{venda.customerPhone}</p>
            )}
          </div>

          <div className="sm:text-right">
            <p className="text-xs text-slate-500 uppercase">Forma de Pagamento</p>
            <p className="font-semibold text-slate-900">
              {LABELS_PAGAMENTO[venda.paymentMethod] || venda.paymentMethod}
            </p>
          </div>
        </div>

        <table className="w-full text-left border-collapse mb-6 text-sm">
          <thead>
            <tr className="border-b border-slate-300 text-xs uppercase text-slate-500">
              <th className="py-2">Cód.</th>
              <th className="py-2">Descrição da Peça</th>
              <th className="py-2 text-center">Qtd</th>
              <th className="py-2 text-right">Unit.</th>
              <th className="py-2 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {venda.items.map((item) => (
              <tr key={item.id}>
                <td className="py-3 font-mono text-xs text-slate-600">
                  {item.part.sku}
                </td>
                <td className="py-3">
                  <div className="font-medium text-slate-900">{item.part.name}</div>
                  {item.part.brand && (
                    <div className="text-xs text-slate-500">{item.part.brand}</div>
                  )}
                </td>
                <td className="py-3 text-center font-semibold">{item.quantity}</td>
                <td className="py-3 text-right text-slate-600">
                  {formatarMoeda(item.unitPrice)}
                </td>
                <td className="py-3 text-right font-semibold text-slate-900">
                  {formatarMoeda(item.subtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-t border-slate-300 pt-4 flex flex-col items-end space-y-1 text-sm">
          <div className="flex justify-between w-56 text-slate-600">
            <span>Subtotal:</span>
            <span>{formatarMoeda(subtotal)}</span>
          </div>

          {Number(venda.discount) > 0 && (
            <div className="flex justify-between w-56 text-emerald-700">
              <span>Desconto:</span>
              <span>- {formatarMoeda(venda.discount)}</span>
            </div>
          )}

          <div className="flex justify-between w-56 text-lg font-extrabold text-slate-900 pt-2 border-t border-slate-200">
            <span>TOTAL:</span>
            <span>{formatarMoeda(venda.totalAmount)}</span>
          </div>
        </div>

        {venda.notes && (
          <div className="mt-6 pt-4 border-t border-dashed border-slate-300 text-xs text-slate-600">
            <strong>Observações:</strong> {venda.notes}
          </div>
        )}

        <div className="mt-12 pt-6 grid grid-cols-2 gap-8 text-center text-xs text-slate-500">
          <div className="border-t border-slate-400 pt-2">Assinatura do Responsável</div>
          <div className="border-t border-slate-400 pt-2">Assinatura do Cliente</div>
        </div>
      </div>
    </main>
  );
}