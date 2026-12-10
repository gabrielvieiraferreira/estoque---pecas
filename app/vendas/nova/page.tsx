import Link from 'next/link';
import { prisma } from '../../../lib/prisma';
import VendaForm from './VendaForm';

export const dynamic = 'force-dynamic';

export default async function NovaVendaPage() {
  const pecas = await prisma.part.findMany({
    where: {
      active: true,
      currentStock: { gt: 0 },
    },
    orderBy: { name: 'asc' },
  });

  // Converte Decimal do Prisma para number simples antes de passar ao componente cliente
  const pecasSerializadas = pecas.map((p) => ({
    id: p.id,
    sku: p.sku,
    name: p.name,
    brand: p.brand,
    location: p.location,
    salePrice: Number(p.salePrice),
    currentStock: p.currentStock,
  }));

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Nova Venda / Emitir Recibo</h1>
            <p className="text-sm text-slate-500">
              Selecione as peças para dar baixa automática no estoque
            </p>
          </div>
          <Link
            href="/pecas"
            className="text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            ← Voltar ao Catálogo
          </Link>
        </div>

        <VendaForm pecas={pecasSerializadas} />
      </div>
    </main>
  );
}