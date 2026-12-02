/* Farma Sylveon - dados, login e utilitários compartilhados.
   Tudo fica no localStorage do navegador (projeto acadêmico, sem servidor). */

const DB = {
  get(chave, padrao) {
    try {
      const valor = localStorage.getItem('fv_' + chave);
      return valor ? JSON.parse(valor) : padrao;
    } catch { return padrao; }
  },
  set(chave, valor) { localStorage.setItem('fv_' + chave, JSON.stringify(valor)); },
  proximoId(lista) { return lista.reduce((m, i) => Math.max(m, i.id), 0) + 1; }
};

async function gerarHash(texto) {
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fv:' + texto));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381; // alternativa simples se o navegador não tiver crypto.subtle
  for (const c of 'fv:' + texto) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0;
  return 'x' + h;
}

async function iniciarDB() {
  if (DB.get('iniciado')) return;
  DB.set('usuarios', [
    { id: 1, nome: 'Administrador', email: 'admin@farmavida.com', senha: await gerarHash('admin123'), perfil: 'admin' },
    { id: 2, nome: 'Carlos Atendente', email: 'func@farmavida.com', senha: await gerarHash('func123'), perfil: 'funcionario' },
    { id: 3, nome: 'Maria Cliente', email: 'cliente@farmavida.com', senha: await gerarHash('cliente123'), perfil: 'cliente' }
  ]);
  const p = (id, nome, categoria, preco, estoque) => ({ id, nome, categoria, preco, estoque });
  DB.set('produtos', [
    p(1, 'Dipirona 500mg (10 comprimidos)', 'Medicamentos', 7.9, 60),
    p(2, 'Paracetamol 750mg (20 comprimidos)', 'Medicamentos', 12.5, 45),
    p(3, 'Ibuprofeno 400mg (10 cápsulas)', 'Medicamentos', 16.9, 8),
    p(4, 'Soro fisiológico 500ml', 'Primeiros socorros', 6.5, 30),
    p(5, 'Curativo adesivo (30 unidades)', 'Primeiros socorros', 9.9, 4),
    p(6, 'Vitamina C 1g (30 efervescentes)', 'Vitaminas', 24.9, 25),
    p(7, 'Ômega 3 (60 cápsulas)', 'Vitaminas', 39.9, 14),
    p(8, 'Protetor solar FPS 50 (200ml)', 'Cuidados com a pele', 49.9, 18),
    p(9, 'Hidratante corporal (400ml)', 'Cuidados com a pele', 27.5, 22),
    p(10, 'Shampoo anticaspa (200ml)', 'Higiene', 21.9, 0),
    p(11, 'Escova de dentes macia', 'Higiene', 8.9, 70),
    p(12, 'Termômetro digital', 'Equipamentos', 29.9, 12)
  ]);
  DB.set('pedidos', []);
  DB.set('iniciado', 1);
}

const Auth = {
  usuario() {
    try { return JSON.parse(sessionStorage.getItem('fv_sessao') || localStorage.getItem('fv_sessao') || 'null'); }
    catch { return null; }
  },
  entrar(u, lembrar) {
    this.sair(false);
    const dados = JSON.stringify({ id: u.id, nome: u.nome, perfil: u.perfil });
    (lembrar ? localStorage : sessionStorage).setItem('fv_sessao', dados);
  },
  sair(redirecionar = true) {
    sessionStorage.removeItem('fv_sessao');
    localStorage.removeItem('fv_sessao');
    if (redirecionar) location.href = 'index.html';
  },
  // Bloqueia a página se o perfil logado não for um dos permitidos.
  exigir(perfis) {
    const u = this.usuario();
    if (!u || !perfis.includes(u.perfil)) { location.href = 'index.html'; return null; }
    return u;
  },
  destino(perfil) { return perfil === 'cliente' ? 'loja.html' : 'painel.html'; }
};

const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NOMES_PERFIL = { admin: 'Administrador', funcionario: 'Funcionário', cliente: 'Cliente' };

function aviso(texto) {
  let el = document.getElementById('aviso');
  if (!el) { el = document.createElement('div'); el.id = 'aviso'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = texto;
  el.classList.add('on');
  clearTimeout(aviso.t);
  aviso.t = setTimeout(() => el.classList.remove('on'), 2600);
}