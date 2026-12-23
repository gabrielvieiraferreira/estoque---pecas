import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '../lib/prisma';
import { getSession, destroySession } from '../lib/auth';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const sessao = await getSession();
  const isAdmin = sessao?.role === 'ADMIN';

  async function sair() {
    'use server';
    await destroySession();
    redirect('/login');
  }

  const [pecasAtivas, vendasConcluidas, ultimasVendas] = await Promise.all([
    prisma.part.findMany({
      where: { active: true },
      orderBy: { currentStock: 'asc' },
    }),
    prisma.sale.findMany({
      where: { status: 'COMPLETED' },
      include: {
        items: {
          include: { part: true },
        },
      },
    }),
    prisma.sale.findMany({
      where: { status: 'COMPLETED' },
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    }),
  ]);

  const formatarMoeda = (valor: number) =>
    valor.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });

  const formatarPercentual = (valor: number) =>
    `${valor.toFixed(1).replace('.', ',')}%`;

  const totalUnidades = pecasAtivas.reduce((acc, p) => acc + p.currentStock, 0);

  // Patrimônio do estoque parado — calculado apenas para ADMIN
  const custoTotalEstoque = isAdmin
    ? pecasAtivas.reduce(
        (acc, p) => acc + Number(p.costPrice) * p.currentStock,
        0
      )
    : 0;

  const vendaTotalEstoque = isAdmin
    ? pecasAtivas.reduce(
        (acc, p) => acc + Number(p.salePrice) * p.currentStock,
        0
      )
    : 0;

  const lucroPrevistoEstoque = isAdmin
    ? vendaTotalEstoque - custoTotalEstoque
    : 0;

  const margemLucroEstoque =
    isAdmin && vendaTotalEstoque > 0
      ? (lucroPrevistoEstoque / vendaTotalEstoque) * 100
      : 0;

  const faturamentoTotal = vendasConcluidas.reduce(
    (acc, v) => acc + Number(v.totalAmount),
    0
  );

  // Calcula o custo total dos itens vendidos para exibir o Lucro Líquido ao Admin
  const custoTotalVendido = isAdmin
    ? vendasConcluidas.reduce((accVenda, venda) => {
        const custoItens = venda.items.reduce((accItem, item) => {
          const custoUnitario =
            Number(item.costPrice) > 0
              ? Number(item.costPrice)
              : Number(item.part.costPrice);
          return accItem + custoUnitario * item.quantity;
        }, 0);
        return accVenda + custoItens;
      }, 0)
    : 0;

  const lucroLiquido = isAdmin ? faturamentoTotal - custoTotalVendido : 0;

  const margemLucroVendas =
    isAdmin && faturamentoTotal > 0
      ? (lucroLiquido / faturamentoTotal) * 100
      : 0;

  const totalFiadoPendente = vendasConcluidas
    .filter((v) => v.paymentMethod === 'ON_CREDIT' && !v.paid)
    .reduce((acc, v) => acc + Number(v.totalAmount), 0);

  const pecasEstoqueBaixo = pecasAtivas.filter(
    (p) => p.currentStock <= p.minStock
  );

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <div className="max-w-6xl mx-auto">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
              Controle de Estoque — Galpão de Peças
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Olá, <strong>{sessao?.name}</strong> (
              {isAdmin ? 'Administrador' : 'Operador'})
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isAdmin && (
              <Link
                href="/usuarios"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Gerenciar Usuários
              </Link>
            )}
            <form action={sair}>
              <button
                type="submit"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                Sair
              </button>
            </form>
          </div>
        </div>

        {/* Atalhos Principais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <Link
            href="/vendas/nova"
            className="rounded-xl bg-emerald-600 p-5 text-white shadow-sm hover:bg-emerald-700 transition flex flex-col justify-between"
          >
            <span className="text-xs uppercase font-bold tracking-wider text-emerald-100">
              Balcão / Saída
            </span>
            <span className="text-lg font-bold mt-2">+ Nova Venda</span>
          </Link>

          <Link
            href="/pecas"
            className="rounded-xl bg-blue-600 p-5 text-white shadow-sm hover:bg-blue-700 transition flex flex-col justify-between"
          >
            <span className="text-xs uppercase font-bold tracking-wider text-blue-100">
              Consulta e Preços
            </span>
            <span className="text-lg font-bold mt-2">Catálogo de Peças</span>
          </Link>

          <Link
            href="/estoque/entrada"
            className="rounded-xl bg-white border border-slate-200 p-5 text-slate-900 shadow-sm hover:bg-slate-100 transition flex flex-col justify-between"
          >
            <span className="text-xs uppercase font-bold tracking-wider text-blue-600">
              Fornecedor
            </span>
            <span className="text-lg font-bold mt-2">+ Entrada Estoque</span>
          </Link>

          <Link
            href="/fiado"
            className="rounded-xl bg-white border border-slate-200 p-5 text-slate-900 shadow-sm hover:bg-slate-100 transition flex flex-col justify-between"
          >
            <span className="text-xs uppercase font-bold tracking-wider text-amber-600">
              A Prazo
            </span>
            <span className="text-lg font-bold mt-2">Contas a Receber</span>
          </Link>

          <Link
            href="/vendas"
            className="rounded-xl bg-white border border-slate-200 p-5 text-slate-900 shadow-sm hover:bg-slate-100 transition flex flex-col justify-between"
          >
            <span className="text-xs uppercase font-bold tracking-wider text-slate-400">
              2ª Via e Estorno
            </span>
            <span className="text-lg font-bold mt-2">Histórico Vendas</span>
          </Link>
        </div>

        {/* Cards de Resumo Financeiro e Estoque */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            isAdmin ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
          } gap-4 mb-4`}
        >
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Peças em Estoque
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {totalUnidades}{' '}
              <span className="text-sm font-normal text-slate-500">
                un ({pecasAtivas.length} tipos)
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Total em Vendas
            </p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">
              {formatarMoeda(faturamentoTotal)}
            </p>
          </div>

          {isAdmin && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Lucro Líquido (Vendas)
              </p>
              <p className="text-2xl font-extrabold text-blue-700 mt-1">
                {formatarMoeda(lucroLiquido)}
              </p>
              <p className="text-xs font-semibold text-blue-600 mt-1">
                Margem: {formatarPercentual(margemLucroVendas)}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Fiado a Receber
            </p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">
              {formatarMoeda(totalFiadoPendente)}
            </p>
          </div>
        </div>

        {/* Patrimônio do Estoque — Restrito ao Administrador */}
        {isAdmin && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Valor Total de Custo (Estoque)
              </p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">
                {formatarMoeda(custoTotalEstoque)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Valor Total de Venda (Estoque)
              </p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">
                {formatarMoeda(vendaTotalEstoque)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Lucro Previsto (Estoque)
              </p>
              <p className="text-2xl font-extrabold text-blue-700 mt-1">
                {formatarMoeda(lucroPrevistoEstoque)}
              </p>
              <p className="text-xs font-semibold text-blue-600 mt-1">
                Margem: {formatarPercentual(margemLucroEstoque)}
              </p>
            </div>
          </div>
        )}

        {/* Duas Colunas: Alertas e Últimas Vendas */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Alertas de Reposição */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Alerta de Estoque Baixo ({pecasEstoqueBaixo.length})
              </h2>
              <Link
                href="/pecas"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Ver todas
              </Link>
            </div>

            {pecasEstoqueBaixo.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Nenhuma peça abaixo do estoque mínimo no momento.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {pecasEstoqueBaixo.slice(0, 6).map((peca) => (
                  <div
                    key={peca.id}
                    className="py-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-semibold text-sm text-slate-900">
                        {peca.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        SKU: {peca.sku} • Mínimo: {peca.minStock} un
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
                      {peca.currentStock} un
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Últimos Recibos Emitidos */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Últimos Recibos Emitidos
              </h2>
              <Link
                href="/vendas"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Ver histórico
              </Link>
            </div>

            {ultimasVendas.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Nenhuma venda realizada ainda.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {ultimasVendas.map((venda) => (
                  <div
                    key={venda.id}
                    className="py-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-semibold text-sm text-slate-900">
                        Recibo #{String(venda.receiptNumber).padStart(5, '0')} —{' '}
                        {venda.customerName || 'Balcão'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(venda.createdAt).toLocaleDateString('pt-BR')} •{' '}
                        {venda.items.length}{' '}
                        {venda.items.length === 1 ? 'item' : 'itens'}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-bold text-sm text-emerald-700">
                        {formatarMoeda(Number(venda.totalAmount))}
                      </span>
                      <Link
                        href={`/vendas/${venda.id}/recibo`}
                        className="text-xs font-semibold text-blue-600 hover:underline"
                      >
                        Abrir
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}