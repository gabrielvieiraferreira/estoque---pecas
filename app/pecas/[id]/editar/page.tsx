import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { prisma } from '../../../../lib/prisma';

interface EditarPecaPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditarPecaPage({ params }: EditarPecaPageProps) {
  const { id } = await params;

  const [peca, categorias] = await Promise.all([
    prisma.part.findUnique({ where: { id } }),
    prisma.category.findMany({ orderBy: { name: 'asc' } }),
  ]);

  if (!peca) {
    notFound();
  }

  async function atualizarPeca(formData: FormData) {
    'use server';

    const sku = String(formData.get('sku') || '').trim();
    const manufacturerCode = String(formData.get('manufacturerCode') || '').trim() || null;
    const name = String(formData.get('name') || '').trim();
    const brand = String(formData.get('brand') || '').trim() || null;
    const description = String(formData.get('description') || '').trim() || null;
    const location = String(formData.get('location') || '').trim() || null;
    const categoryId = String(formData.get('categoryId') || '');

    const costPrice = parseFloat(String(formData.get('costPrice') || '0').replace(',', '.'));
    const salePrice = parseFloat(String(formData.get('salePrice') || '0').replace(',', '.'));
    const currentStock = parseInt(String(formData.get('currentStock') || '0'), 10);
    const minStock = parseInt(String(formData.get('minStock') || '1'), 10);

    await prisma.part.update({
      where: { id },
      data: {
        sku,
        manufacturerCode,
        name,
        brand,
        description,
        location,
        costPrice,
        salePrice,
        currentStock,
        minStock,
        categoryId,
      },
    });

    redirect('/pecas');
  }

  async function excluirPeca() {
    'use server';

    // Desativa a peça sem apagar o histórico de vendas antigas
    await prisma.part.update({
      where: { id },
      data: { active: false },
    });

    redirect('/pecas');
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <div className="max-w-2xl mx-auto bg-white rounded-xl border border-slate-200 p-6 md:p-8 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Editar Peça</h1>
          <Link href="/pecas" className="text-sm text-slate-500 hover:text-slate-800">
            ← Voltar ao catálogo
          </Link>
        </div>

        <form action={atualizarPeca} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Código Interno (SKU) *
              </label>
              <input
                type="text"
                name="sku"
                defaultValue={peca.sku}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Código do Fabricante
              </label>
              <input
                type="text"
                name="manufacturerCode"
                defaultValue={peca.manufacturerCode || ''}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nome da Peça *
            </label>
            <input
              type="text"
              name="name"
              defaultValue={peca.name}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Marca
              </label>
              <input
                type="text"
                name="brand"
                defaultValue={peca.brand || ''}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Categoria *
              </label>
              <select
                name="categoryId"
                defaultValue={peca.categoryId}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white"
              >
                {categorias.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Localização no Galpão
            </label>
            <input
              type="text"
              name="location"
              defaultValue={peca.location || ''}
              placeholder="Ex: Corredor A - Prateleira 2"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Preço de Custo (R$) *
              </label>
              <input
                type="text"
                name="costPrice"
                defaultValue={String(peca.costPrice).replace('.', ',')}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Preço de Venda (R$) *
              </label>
              <input
                type="text"
                name="salePrice"
                defaultValue={String(peca.salePrice).replace('.', ',')}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Quantidade em Estoque *
              </label>
              <input
                type="number"
                name="currentStock"
                defaultValue={peca.currentStock}
                min={0}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Estoque Mínimo (Alerta) *
              </label>
              <input
                type="number"
                name="minStock"
                defaultValue={peca.minStock}
                min={0}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Descrição / Aplicações
            </label>
            <textarea
              name="description"
              rows={2}
              defaultValue={peca.description || ''}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <Link
              href="/pecas"
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Salvar Alterações
            </button>
          </div>
        </form>

        {/* Botão para remover a peça da listagem */}
        <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Deseja remover esta peça do catálogo ativo?
          </span>
          <form action={excluirPeca}>
            <button
              type="submit"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              Remover Peça
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}