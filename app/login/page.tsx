import { redirect } from 'next/navigation';
import { prisma } from '../../lib/prisma';
import { createSession, hashPassword, verifyPassword } from '../../lib/auth';

interface LoginPageProps {
  searchParams: Promise<{ erro?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { erro } = await searchParams;

  async function entrar(formData: FormData) {
    'use server';

    const email = String(formData.get('email') || '').trim().toLowerCase();
    const password = String(formData.get('password') || '');

    if (!email || !password) {
      redirect('/login?erro=Preencha+e-mail+e+senha');
    }

    const usuario = await prisma.user.findUnique({
      where: { email },
    });

    if (!usuario) {
      redirect('/login?erro=Usuario+nao+encontrado');
    }

    // Se o usuário inicial ainda não tiver senha definida, grava esta como a senha dele
    if (!usuario.password) {
      const novaSenhaHash = hashPassword(password);
      await prisma.user.update({
        where: { id: usuario.id },
        data: { password: novaSenhaHash },
      });
    } else {
      const senhaValida = verifyPassword(password, usuario.password);
      if (!senhaValida) {
        redirect('/login?erro=Senha+incorreta');
      }
    }

    await createSession({
      id: usuario.id,
      name: usuario.name,
      email: usuario.email,
      role: usuario.role,
    });

    redirect('/');
  }

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-4 text-slate-900">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold text-slate-900">
            Galpão de Peças
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Acesse o sistema de estoque e recibos
          </p>
        </div>

        {erro && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-xs font-semibold text-red-700 text-center">
            {erro}
          </div>
        )}

        <form action={entrar} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              E-mail de acesso
            </label>
            <input
              type="email"
              name="email"
              required
              placeholder="admin@galpao.com"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Senha
            </label>
            <input
              type="password"
              name="password"
              required
              placeholder="••••••••"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-blue-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 transition"
          >
            Entrar no Sistema
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Primeiro acesso: use o e-mail cadastrado no banco e defina sua senha.
        </p>
      </div>
    </main>
  );
}