import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { prisma } from '../../lib/prisma';
import { getSession, hashPassword } from '../../lib/auth';

export default async function UsuariosPage() {
  const sessao = await getSession();
  if (!sessao || sessao.role !== 'ADMIN') {
    redirect('/');
  }

  const usuarios = await prisma.user.findMany({
    orderBy: { createdAt: 'asc' },
  });

  async function criarUsuario(formData: FormData) {
    'use server';

    const atual = await getSession();
    if (!atual || atual.role !== 'ADMIN') return;

    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim().toLowerCase();
    const password = String(formData.get('password') || '');
    const role = formData.get('role') === 'ADMIN' ? 'ADMIN' : 'OPERATOR';

    if (!name || !email || !password) return;

    await prisma.user.create({
      data: {
        name,
        email,
        password: hashPassword(password),
        role,
      },
    });

    revalidatePath('/usuarios');
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-800">
              ← Voltar ao Início
            </Link>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">Usuários do Sistema</h1>
          </div>
        </div>

        {/* Formulário de Novo Usuário */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm mb-6">
          <h2 className="text-base font-bold mb-4">Cadastrar Novo Acesso</h2>
          <form action={criarUsuario} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              name="name"
              required
              placeholder="Nome (Ex: João)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="email"
              name="email"
              required
              placeholder="E-mail de login"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="password"
              name="password"
              required
              placeholder="Senha"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <select
                name="role"
                className="rounded-lg border border-slate-300 px-2 py-2 text-sm bg-white flex-1"
              >
                <option value="OPERATOR">Operador</option>
                <option value="ADMIN">Admin</option>
              </select>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Criar
              </button>
            </div>
          </form>
        </div>

        {/* Lista de Usuários */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-100 text-xs uppercase text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Nome</th>
                <th className="py-3 px-4">E-mail</th>
                <th className="py-3 px-4">Nível</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 font-semibold">{u.name}</td>
                  <td className="py-3 px-4 text-slate-600">{u.email}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        u.role === 'ADMIN'
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {u.role === 'ADMIN' ? 'Administrador' : 'Operador'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}