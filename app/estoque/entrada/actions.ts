'use server';

import { redirect } from 'next/navigation';
import { prisma } from '../../../lib/prisma';
import { getSession } from '../../../lib/auth';

interface ItemEntradaInput {
  partId: string;
  quantity: number;
  newCostPrice: number;
}

export async function registrarEntradaEstoque(dados: {
  fornecedor: string;
  items: ItemEntradaInput[];
}) {
  if (!dados.items || dados.items.length === 0) {
    throw new Error('Adicione pelo menos uma peça para dar entrada.');
  }

  const sessao = await getSession();
  if (!sessao) {
    throw new Error('Sessão expirada. Faça login novamente.');
  }

  const motivo = dados.fornecedor.trim()
    ? `Compra / Fornecedor: ${dados.fornecedor.trim()}`
    : 'Entrada / Reposição de estoque';

  await prisma.$transaction(async (tx) => {
    for (const item of dados.items) {
      if (item.quantity <= 0) continue;

      await tx.part.update({
        where: { id: item.partId },
        data: {
          currentStock: { increment: item.quantity },
          ...(item.newCostPrice > 0 ? { costPrice: item.newCostPrice } : {}),
        },
      });

      await tx.stockMovement.create({
        data: {
          type: 'IN',
          quantity: item.quantity,
          reason: motivo,
          partId: item.partId,
          userId: sessao.id,
        },
      });
    }
  });

  redirect('/pecas');
}