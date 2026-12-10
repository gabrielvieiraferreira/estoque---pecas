import Link from 'next/link';
import { prisma } from '../../../lib/prisma';
import { getSession } from '../../../lib/auth';
import EntradaForm from './EntradaForm';

export const dynamic = 'force-dynamic';

export default async function EntradaEstoquePage() {
  const [pecas, sessao] = await Promise.all([
    prisma.part.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
    }),
    getSession(),
  ]);

  const pecasSerializadas = pecas.map((p) => ({
    id: p.id,
    sku: p.sku,
    name: p.name,
    brand: p.brand,
    costPrice: Number(p.costPrice),
    currentStock: p.currentStock,
  }));

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-800">
              ← Voltar ao Início
            </Link>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              Entrada / Reposição de Estoque
            </h1>
            <p className="text-sm text-slate-500">
              Registre compras de fornecedores e some unidades ao catálogo
            </p>
          </div>
        </div>

        <EntradaForm
          pecas={pecasSerializadas}
          isAdmin={sessao?.role === 'ADMIN'}
        />
      </div>
    </main>
  );
}