# Sistema de Gestão de Estoque e Vendas — Galpão de Peças

Aplicação web full-stack desenvolvida para modernizar o controle de inventário, precificação, vendas no balcão, emissão de recibos e contas a receber de um galpão de peças.

## Funcionalidades Principais

- **Autenticação e Controle de Acesso (RBAC):** Login seguro com hash `scrypt`, sessões assinadas via cookies `httpOnly` e separação de permissões entre **Administrador** (acesso total, custos e lucro líquido) e **Operador** (balcão e vendas sem exposição de custos).
- **Catálogo de Peças e Alertas Inteligentes:** Busca instantânea por nome, marca, SKU ou código de fabricante, ajuste rápido de estoque e configuração individual de estoque mínimo por peça.
- **Frente de Caixa (PDV) e Recibos:** Venda com múltiplos itens, baixa atômica de estoque via transações (`$transaction`), emissão de recibo numerado pronto para impressão e envio direto via WhatsApp.
- **Gestão Financeira e Reposição:** Controle de vendas a prazo (Contas a Receber / Fiado), estorno de vendas com devolução automática ao estoque, lançamento de entrada por fornecedor e cálculo de lucro líquido estimado.

## Stack Tecnológica

- **Frontend & Backend:** Next.js (App Router & Server Actions), React, TypeScript
- **Estilização:** Tailwind CSS (Design responsivo Mobile-First)
- **Banco de Dados & ORM:** PostgreSQL (Supabase) com Prisma ORM
- **Infraestrutura:** Deploy contínuo na Vercel

## Como Executar Localmente

1. Clone o repositório e instale as dependências:
   ```bash
   npm install
