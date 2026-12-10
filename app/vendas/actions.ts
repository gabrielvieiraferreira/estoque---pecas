'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { prisma } from '../../lib/prisma';
import { getSession } from '../../lib/auth';
import { PaymentMethod } from '../generated/prisma/client';

interface ItemCarrinhoInput {
  partId: string;
  quantity: number;
  unitPrice: number;
}

export async function finalizarVenda(dados: {
  customerName: string;
  customerPhone: string;
  paymentMethod: PaymentMethod;
  discount: number;
  notes: string;
  items: ItemCarrinhoInput[];
}) {
  if (!dados.items || dados.items.length === 0) {
    throw new Error('Adicione pelo menos uma peça ao carrinho.');
  }

  const sessao = await getSession();
  if (!sessao) {
    throw new Error('Sessão expirada. Faça login novamente.');
  }

  const usuario = await prisma.user.findUnique({ where: { id: sessao.id } });
  if (!usuario) {
    throw new Error('Usuário não encontrado no sistema.');
  }

  const subtotalGeral = dados.items.reduce(
    (acc, item) => acc + item.unitPrice * item.quantity,
    0
  );
  const desconto = Math.max(0, Number(dados.discount) || 0);
  const totalAmount = Math.max(0, subtotalGeral - desconto);
  const isFiado = dados.paymentMethod === 'ON_CREDIT';

  const vendaCriada = await prisma.$transaction(async (tx) => {
    const itensComCusto: {
      partId: string;
      quantity: number;
      costPrice: number;
      unitPrice: number;
      subtotal: number;
    }[] = [];

    for (const item of dados.items) {
      const peca = await tx.part.findUnique({ where: { id: item.partId } });
      if (!peca || peca.currentStock < item.quantity) {
        throw new Error(
          `Estoque insuficiente para a peça "${peca?.name || 'selecionada'}".`
        );
      }

      await tx.part.update({
        where: { id: item.partId },
        data: { currentStock: { decrement: item.quantity } },
      });

      await tx.stockMovement.create({
        data: {
          type: 'OUT',
          quantity: item.quantity,
          reason: 'Venda balcão',
          partId: item.partId,
          userId: usuario.id,
        },
      });

      itensComCusto.push({
        partId: item.partId,
        quantity: item.quantity,
        costPrice: Number(peca.costPrice),
        unitPrice: item.unitPrice,
        subtotal: item.unitPrice * item.quantity,
      });
    }

    return tx.sale.create({
      data: {
        customerName: dados.customerName.trim() || null,
        customerPhone: dados.customerPhone.trim() || null,
        totalAmount,
        discount: desconto,
        paymentMethod: dados.paymentMethod,
        paid: !isFiado,
        paidAt: isFiado ? null : new Date(),
        notes: dados.notes.trim() || null,
        userId: usuario.id,
        items: {
          create: itensComCusto,
        },
      },
    });
  });

  revalidatePath('/vendas');
  revalidatePath('/vendas/nova');
  revalidatePath('/pecas');
  revalidatePath('/fiado');
  revalidatePath('/');

  redirect(`/vendas/${vendaCriada.id}/recibo`);
}