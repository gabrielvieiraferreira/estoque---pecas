import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '../../../lib/prisma';

export default async function NovaPecaPage() {
  // 1. Busca as categorias que você criou no Supabase para preencher a lista
  const categorias = await prisma.category.findMany({
    orderBy: { name: 'asc' },
  });

  // 2. Ação de servidor que guarda a peça na base de dados
  async function criarPeca(formData: FormData) {
    'use server';

    const sku = String(formData.get('sku') || '').trim();
    const manufacturerCode = String(formData.get('manufacturerCode') || '').trim() || null;
    const name = String(formData.get('name') || '').trim();
    const brand = String(formData.get('brand') || '').trim() || null;
    const description = String(formData.get('description') || '').trim() || null;
    const location = String(formData.get('location') || '').trim() || null;
    const categoryId = String(formData.get('categoryId') || '');

    // Converte vírgula para ponto caso digite preço no formato brasileiro (ex: 45,90 -> 45.90)
    const costPrice = parseFloat(String(formData.get('costPrice') || '0').replace(',', '.'));
    const salePrice = parseFloat(String(formData.get('salePrice') || '0').replace(',', '.'));
    const currentStock = parseInt(String(formData.get('currentStock') || '0'), 10);
    const minStock = parseInt(String(formData.get('minStock') || '1'), 10);

    await prisma.part.create({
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

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <div className="max-w-2xl mx-auto bg-white rounded-xl border border-slate-200 p-6 md:p-8 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Cadastrar Nova Peça</h1>
          <Link href="/pecas" className="text-sm text-slate-500 hover:text-slate-800">
            ← Voltar ao catálogo
          </Link>
        </div>

        <form action={criarPeca} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Código Interno (SKU) *
              </label>
              <input
                type="text"
                name="sku"
                required
                placeholder="Ex: PEC-001"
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
                placeholder="Ex: 0986B02345"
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
              required
              placeholder="Ex: Filtro de Óleo do Motor"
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
                placeholder="Ex: Bosch, Tecfil, SKF"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Categoria *
              </label>
              <select
                name="categoryId"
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
                required
                placeholder="Ex: 25,50"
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
                required
                placeholder="Ex: 45,00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Quantidade Inicial em Estoque *
              </label>
              <input
                type="number"
                name="currentStock"
                defaultValue={1}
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
                defaultValue={2}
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
              placeholder="Ex: Compatível com motores 1.0 e 1.4..."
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
              Salvar Peça
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}