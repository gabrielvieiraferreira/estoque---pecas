import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { prisma } from '../../lib/prisma';
import { getSession } from '../../lib/auth';

interface PecasPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function PecasPage({ searchParams }: PecasPageProps) {
  const [{ q }, sessao] = await Promise.all([searchParams, getSession()]);
  const query = q?.trim() || '';
  const isAdmin = sessao?.role === 'ADMIN';

  async function alterarEstoque(formData: FormData) {
    'use server';

    const id = String(formData.get('id'));
    const delta = Number(formData.get('delta'));

    const pecaAtual = await prisma.part.findUnique({ where: { id } });
    if (!pecaAtual) return;

    const novoEstoque = Math.max(0, pecaAtual.currentStock + delta);

    await prisma.part.update({
      where: { id },
      data: { currentStock: novoEstoque },
    });

    revalidatePath('/pecas');
    revalidatePath('/');
  }

  async function alterarEstoqueMinimo(formData: FormData) {
    'use server';

    const id = String(formData.get('id'));
    const novoMinimo = Math.max(0, Number(formData.get('minStock')) || 0);

    await prisma.part.update({
      where: { id },
      data: { minStock: novoMinimo },
    });

    revalidatePath('/pecas');
    revalidatePath('/');
  }

  const pecas = await prisma.part.findMany({
    where: {
      active: true,
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { brand: { contains: query, mode: 'insensitive' } },
              { sku: { contains: query, mode: 'insensitive' } },
              { manufacturerCode: { contains: query, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: {
      category: true,
    },
    orderBy: {
      name: 'asc',
    },
  });

  const formatarMoeda = (valor: unknown) =>
    Number(valor).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <div className="max-w-6xl mx-auto">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-800">
              ← Voltar ao Início
            </Link>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">Catálogo de Peças</h1>
            <p className="text-sm text-slate-500">
              {pecas.length} {pecas.length === 1 ? 'item encontrado' : 'itens encontrados'}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/vendas/nova"
              className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
            >
              Nova Venda / Recibo
            </Link>

            <Link
              href="/pecas/nova"
              className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition"
            >
              + Cadastrar Nova Peça
            </Link>
          </div>
        </div>

        {/* Barra de Busca */}
        <form method="GET" className="mb-6 flex gap-2">
          <input
            type="text"
            name="q"
            defaultValue={query}
            placeholder="Buscar por nome, marca, SKU ou código..."
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base shadow-sm focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-slate-800 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700 transition"
          >
            Buscar
          </button>
          {query && (
            <Link
              href="/pecas"
              className="rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100 flex items-center"
            >
              Limpar
            </Link>
          )}
        </form>

        {/* Estado Vazio */}
        {pecas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-slate-600 font-medium mb-2">
              {query
                ? `Nenhuma peça encontrada para "${query}".`
                : 'Nenhuma peça cadastrada no galpão ainda.'}
            </p>
            <p className="text-sm text-slate-400">
              Clique em "+ Cadastrar Nova Peça" para adicionar o primeiro item.
            </p>
          </div>
        ) : (
          <>
            {/* VISÃO CELULAR / TABLET */}
            <div className="grid grid-cols-1 gap-4 md:hidden">
              {pecas.map((peca) => {
                const estoqueBaixo = peca.currentStock <= peca.minStock;
                return (
                  <div
                    key={peca.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <div>
                        <span className="text-xs font-mono uppercase bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                          {peca.sku}
                        </span>
                        <h2 className="text-lg font-bold mt-1">{peca.name}</h2>
                        <p className="text-sm text-slate-500">
                          {peca.brand || 'Sem marca'} • {peca.category.name}
                        </p>
                      </div>
                      <Link
                        href={`/pecas/${peca.id}/editar`}
                        className="text-xs font-semibold text-blue-600 border border-blue-200 rounded-lg px-3 py-1.5 hover:bg-blue-50"
                      >
                        Editar
                      </Link>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between items-center">
                      <div>
                        <p className="text-xs text-slate-500">
                          Local: <strong>{peca.location || 'Não definido'}</strong> • Alerta mín.:{' '}
                          <strong>{peca.minStock} un</strong>
                        </p>
                        <p className="text-lg font-bold text-blue-700">
                          {formatarMoeda(peca.salePrice)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <form action={alterarEstoque}>
                          <input type="hidden" name="id" value={peca.id} />
                          <input type="hidden" name="delta" value="-1" />
                          <button
                            type="submit"
                            className="h-9 w-9 rounded-lg border border-slate-300 font-bold text-slate-700 hover:bg-slate-100"
                          >
                            -1
                          </button>
                        </form>

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            estoqueBaixo
                              ? 'bg-red-100 text-red-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {peca.currentStock} un
                        </span>

                        <form action={alterarEstoque}>
                          <input type="hidden" name="id" value={peca.id} />
                          <input type="hidden" name="delta" value="1" />
                          <button
                            type="submit"
                            className="h-9 w-9 rounded-lg border border-slate-300 font-bold text-slate-700 hover:bg-slate-100"
                          >
                            +1
                          </button>
                        </form>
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
                    <th className="py-3.5 px-4">SKU / Cód. Fab.</th>
                    <th className="py-3.5 px-4">Peça / Marca</th>
                    <th className="py-3.5 px-4">Categoria</th>
                    <th className="py-3.5 px-4">Localização</th>
                    {isAdmin && <th className="py-3.5 px-4 text-right">Custo</th>}
                    <th className="py-3.5 px-4 text-right">Venda</th>
                    <th className="py-3.5 px-4 text-center">Estoque</th>
                    <th className="py-3.5 px-4 text-center">Alerta Mín.</th>
                    <th className="py-3.5 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {pecas.map((peca) => {
                    const estoqueBaixo = peca.currentStock <= peca.minStock;
                    return (
                      <tr key={peca.id} className="hover:bg-slate-50 transition">
                        <td className="py-3.5 px-4 font-mono text-xs">
                          <div className="font-semibold text-slate-800">{peca.sku}</div>
                          {peca.manufacturerCode && (
                            <div className="text-slate-400">{peca.manufacturerCode}</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{peca.name}</div>
                          <div className="text-xs text-slate-500">{peca.brand || '—'}</div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">{peca.category.name}</td>
                        <td className="py-3.5 px-4 font-medium text-slate-700">
                          {peca.location || '—'}
                        </td>
                        {isAdmin && (
                          <td className="py-3.5 px-4 text-right text-slate-500">
                            {formatarMoeda(peca.costPrice)}
                          </td>
                        )}
                        <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                          {formatarMoeda(peca.salePrice)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-2">
                            <form action={alterarEstoque}>
                              <input type="hidden" name="id" value={peca.id} />
                              <input type="hidden" name="delta" value="-1" />
                              <button
                                type="submit"
                                title="Diminuir 1 unidade"
                                className="h-7 w-7 rounded border border-slate-300 font-bold text-slate-600 hover:bg-slate-100"
                              >
                                -
                              </button>
                            </form>

                            <span
                              className={`min-w-[54px] text-center px-2.5 py-1 rounded-full text-xs font-bold ${
                                estoqueBaixo
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {peca.currentStock} un
                            </span>

                            <form action={alterarEstoque}>
                              <input type="hidden" name="id" value={peca.id} />
                              <input type="hidden" name="delta" value="1" />
                              <button
                                type="submit"
                                title="Adicionar 1 unidade"
                                className="h-7 w-7 rounded border border-slate-300 font-bold text-slate-600 hover:bg-slate-100"
                              >
                                +
                              </button>
                            </form>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <form
                            action={alterarEstoqueMinimo}
                            className="flex items-center justify-center gap-1"
                          >
                            <input type="hidden" name="id" value={peca.id} />
                            <input
                              type="number"
                              name="minStock"
                              defaultValue={peca.minStock}
                              min={0}
                              className="w-14 rounded border border-slate-300 px-2 py-1 text-center text-xs font-semibold text-slate-700"
                            />
                            <button
                              type="submit"
                              className="rounded bg-slate-100 border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                            >
                              OK
                            </button>
                          </form>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            href={`/pecas/${peca.id}/editar`}
                            className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            Editar
                          </Link>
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