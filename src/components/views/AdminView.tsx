import { useEffect, useState, type FormEvent } from 'react';
import {
  Brain,
  Copy,
  Download,
  Edit3,
  ImageOff,
  Megaphone,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  Smartphone,
  UserPlus,
  Users,
  Webhook,
  X,
} from 'lucide-react';
import { APP_CONFIG } from '../../lib/supabase';
import { dataService } from '../../services/dataService';
import type {
  AdminMetrics,
  NivelTreino,
  SalesWebhookLog,
  UserProfile,
  Workout,
} from '../../types/taf';

interface AdminViewProps {
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function AdminView({ onToast }: AdminViewProps) {
  const [metrics, setMetrics] = useState<AdminMetrics>({
    total: 0,
    ativos: 0,
    evasao: 0,
    desertores: [],
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<UserProfile[]>([]);

  // Edição de Recruta
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editDia, setEditDia] = useState('1');
  const [editNivel, setEditNivel] = useState<NivelTreino>('INICIANTE');

  // Novo Recruta (substitui o antigo gerador_logins inseguro)
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPass, setNewPass] = useState('TAF123456');
  const [newNivel, setNewNivel] = useState<NivelTreino>('INICIANTE');
  const [shareText, setShareText] = useState('');

  // Editor de Treino
  const [wkNivel, setWkNivel] = useState<NivelTreino>('INICIANTE');
  const [wkDia, setWkDia] = useState('1');
  const [loadedWorkout, setLoadedWorkout] = useState<Workout | null>(null);
  const [wkTitle, setWkTitle] = useState('');
  const [wkFoco, setWkFoco] = useState('');
  const [wkWarmup, setWkWarmup] = useState('');
  const [wkMain, setWkMain] = useState('');

  // Editor de Mindset
  const [cntDia, setCntDia] = useState('1');
  const [cntTitle, setCntTitle] = useState('');
  const [cntText, setCntText] = useState('');
  const [cntLoaded, setCntLoaded] = useState(false);

  // Aviso Fixo do Comandante
  const [noticeTitle, setNoticeTitle] = useState('Comunicado do Comandante');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [noticeActive, setNoticeActive] = useState(false);
  const [savingNotice, setSavingNotice] = useState(false);

  // Monitor de Vendas
  const [salesLogs, setSalesLogs] = useState<SalesWebhookLog[]>([]);
  const [loadingSales, setLoadingSales] = useState(false);

  const loadUsersAndMetrics = async (q = searchQuery) => {
    const [m, u] = await Promise.all([
      dataService.adminGetMetrics(),
      dataService.adminSearchUsers(q),
    ]);
    setMetrics(m);
    setUsers(u);
  };

  const loadAdminExtras = async () => {
    setLoadingSales(true);
    try {
      const [notice, logs] = await Promise.all([
        dataService.getCommanderNotice(),
        dataService.adminGetSalesLogs(),
      ]);
      if (notice) {
        setNoticeTitle(notice.title || 'Comunicado do Comandante');
        setNoticeMsg(notice.message || '');
        setNoticeActive(Boolean(notice.active));
      }
      setSalesLogs(logs);
    } finally {
      setLoadingSales(false);
    }
  };

  useEffect(() => {
    loadUsersAndMetrics('');
    loadAdminExtras();
  }, []);

  const handleSaveNotice = async () => {
    setSavingNotice(true);
    try {
      await dataService.adminSaveCommanderNotice({
        title: noticeTitle,
        message: noticeMsg,
        active: noticeActive,
      });
      onToast(
        'success',
        noticeActive ? 'Comunicado fixado na tela de todos os alunos!' : 'Comunicado desativado.',
      );
    } catch {
      onToast('error', 'Erro ao salvar comunicado (verifique se a migration foi executada).');
    } finally {
      setSavingNotice(false);
    }
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    loadUsersAndMetrics(searchQuery);
  };

  const handleSaveUser = async () => {
    if (!editingUser) return;
    try {
      await dataService.adminUpdateUser(editingUser.id, {
        dia_atual: Math.min(90, Math.max(1, parseInt(editDia, 10) || 1)),
        nivel: editNivel,
      });
      setEditingUser(null);
      await loadUsersAndMetrics();
      onToast('success', 'Ficha do recruta atualizada!');
    } catch {
      onToast('error', 'Erro ao atualizar ficha (verifique permissões RLS).');
    }
  };

  const handleClearDevice = async (uid: string) => {
    await dataService.adminUpdateUser(uid, { device_id: null });
    await loadUsersAndMetrics();
    onToast('info', 'Dispositivo desvinculado com sucesso.');
  };

  const handleClearAvatar = async (uid: string) => {
    await dataService.adminUpdateUser(uid, { avatar_url: null });
    await loadUsersAndMetrics();
    onToast('info', 'Foto de perfil removida.');
  };

  const handleCreateRecruit = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || newPass.length < 6) {
      onToast('error', 'Preencha nome, e-mail e senha (mínimo 6 caracteres).');
      return;
    }
    try {
      const res = await dataService.adminCreateRecruit({
        nome: newName.trim(),
        email: newEmail.trim(),
        password: newPass.trim(),
        nivel: newNivel,
      });
      const msg = `Seu acesso ao App TAF 90 Dias está liberado.\n\nLink do App: ${window.location.origin}\nLogin: ${newEmail.trim()}\nSenha: ${newPass.trim()}\n\nBom treino!`;
      setShareText(msg);
      setNewName('');
      setNewEmail('');
      await loadUsersAndMetrics();
      onToast('success', res.message);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erro ao criar recruta.');
    }
  };

  const handleLoadWorkout = async () => {
    const d = parseInt(wkDia, 10);
    if (!d || d < 1 || d > 6) {
      onToast('error', 'Informe um dia do microciclo entre 1 e 6.');
      return;
    }
    const wk = await dataService.getWorkout(wkNivel, d);
    if (!wk) {
      onToast('error', 'Treino não encontrado neste slot.');
      return;
    }
    setLoadedWorkout(wk);
    setWkTitle(wk.titulo);
    setWkFoco(wk.foco);
    setWkWarmup(JSON.stringify(wk.aquecimento, null, 2));
    setWkMain(wk.principal.join('\n'));
  };

  const handleSaveWorkout = async () => {
    if (!loadedWorkout) return;
    let parsedWarmup: Workout['aquecimento'];
    try {
      parsedWarmup = JSON.parse(wkWarmup);
    } catch {
      parsedWarmup = wkWarmup
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    const mainArr = wkMain
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await dataService.adminSaveWorkout({
        id: loadedWorkout.id,
        nivel: wkNivel,
        dia: parseInt(wkDia, 10),
        titulo: wkTitle.trim(),
        foco: wkFoco.trim(),
        aquecimento: parsedWarmup,
        principal: mainArr,
      });
      onToast('success', 'Treino atualizado com sucesso!');
    } catch {
      onToast('error', 'Erro ao salvar treino.');
    }
  };

  const handleLoadContent = async () => {
    const d = parseInt(cntDia, 10);
    if (!d || d < 1) return;
    const content = await dataService.adminLoadContent(d);
    setCntTitle(content.mindset_titulo || '');
    setCntText(content.mindset_texto || '');
    setCntLoaded(true);
  };

  const handleSaveContent = async () => {
    const d = parseInt(cntDia, 10);
    if (!d) return;
    try {
      await dataService.adminSaveContent({
        dia: d,
        mindset_titulo: cntTitle.trim(),
        mindset_texto: cntText.trim(),
      });
      onToast('success', `Mindset do Dia ${d} salvo!`);
    } catch {
      onToast('error', 'Erro ao salvar conteúdo diário.');
    }
  };

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-3 gap-3">
        <div className="tactical-solid rounded-2xl p-4 text-center border-t-4 border-t-blue-500">
          <p className="font-heading text-3xl">{metrics.total}</p>
          <p className="text-[11px] font-bold text-slate-400 uppercase">Recrutas</p>
        </div>
        <div className="tactical-solid rounded-2xl p-4 text-center border-t-4 border-t-emerald-500">
          <p className="font-heading text-3xl text-emerald-400">{metrics.ativos}</p>
          <p className="text-[11px] font-bold text-slate-400 uppercase">Ativos (48h)</p>
        </div>
        <div className="tactical-solid rounded-2xl p-4 text-center border-t-4 border-t-rose-500">
          <p className="font-heading text-3xl text-rose-400">{metrics.evasao}</p>
          <p className="text-[11px] font-bold text-slate-400 uppercase">Evasão (&ge;5d)</p>
        </div>
      </div>

      {/* Criar Novo Recruta (Seguro) + Buscar Recrutas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleCreateRecruit} className="tactical-solid rounded-2xl p-5 space-y-3 border-l-4 border-l-emerald-500">
          <h4 className="font-heading text-lg uppercase flex items-center gap-2 text-emerald-400">
            <UserPlus className="w-5 h-5" /> Matricular Novo Recruta
          </h4>
          <p className="text-xs text-slate-400">
            Substitui com segurança o antigo gerador de logins estático.
          </p>

          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nome do Recruta"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
          />
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="E-mail de acesso"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Senha inicial"
              className="px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
            />
            <select
              value={newNivel}
              onChange={(e) => setNewNivel(e.target.value as NivelTreino)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
            >
              <option value="INICIANTE">INICIANTE</option>
              <option value="INTERMEDIARIO">INTERMEDIÁRIO</option>
              <option value="AVANCADO">AVANÇADO</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Criar Login Militar
          </button>

          {shareText && (
            <div className="p-3 rounded-xl bg-slate-950/70 border border-emerald-500/30 space-y-2">
              <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono">{shareText}</pre>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(shareText);
                  onToast('info', 'Credenciais copiadas para o WhatsApp!');
                }}
                className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Copiar Mensagem
              </button>
            </div>
          )}
        </form>

        {/* Buscar Recrutas */}
        <div className="tactical-solid rounded-2xl p-5 space-y-4">
          <h4 className="font-heading text-lg uppercase flex items-center gap-2 text-blue-400">
            <Users className="w-5 h-5" /> Gestão da Tropa
          </h4>
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nome ou e-mail..."
              className="flex-1 px-3.5 py-2 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
            />
            <button
              type="submit"
              className="px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {users.map((u) => (
              <div
                key={u.id}
                className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{u.nome}</p>
                  <p className="text-xs text-slate-400 truncate">{u.email}</p>
                  <p className="text-[11px] text-blue-400">
                    {u.nivel || 'Sem nível'} • Dia {u.dia_atual}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingUser(u);
                      setEditDia(String(u.dia_atual));
                      setEditNivel(u.nivel ?? 'INICIANTE');
                    }}
                    className="p-2 rounded-lg bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 cursor-pointer"
                    title="Editar Ficha"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {u.device_id && (
                    <button
                      type="button"
                      onClick={() => handleClearDevice(u.id)}
                      className="p-2 rounded-lg bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 cursor-pointer"
                      title="Desvincular Aparelho"
                    >
                      <Smartphone className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Edição de Treinos e Máquina de Mindset */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="tactical-solid rounded-2xl p-5 space-y-3 border-l-4 border-l-blue-500">
          <h4 className="font-heading text-lg uppercase text-blue-400">
            Edição de Doutrina (Treinos)
          </h4>
          <div className="flex gap-2">
            <select
              value={wkNivel}
              onChange={(e) => setWkNivel(e.target.value as NivelTreino)}
              className="flex-1 px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
            >
              <option value="INICIANTE">INICIANTE</option>
              <option value="INTERMEDIARIO">INTERMEDIÁRIO</option>
              <option value="AVANCADO">AVANÇADO</option>
            </select>
            <input
              type="number"
              min="1"
              max="6"
              value={wkDia}
              onChange={(e) => setWkDia(e.target.value)}
              className="w-20 px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
              placeholder="Dia"
            />
            <button
              type="button"
              onClick={handleLoadWorkout}
              className="px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
              title="Carregar treino"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>

          {loadedWorkout && (
            <div className="space-y-2.5 pt-2">
              <input
                type="text"
                value={wkTitle}
                onChange={(e) => setWkTitle(e.target.value)}
                placeholder="Título da missão"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
              />
              <input
                type="text"
                value={wkFoco}
                onChange={(e) => setWkFoco(e.target.value)}
                placeholder="Foco"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
              />
              <textarea
                rows={4}
                value={wkWarmup}
                onChange={(e) => setWkWarmup(e.target.value)}
                placeholder="Aquecimento (JSON ou linhas)"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-700/60 text-xs font-mono"
              />
              <textarea
                rows={5}
                value={wkMain}
                onChange={(e) => setWkMain(e.target.value)}
                placeholder="Exercícios principais (1 por linha)"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
              />
              <button
                type="button"
                onClick={handleSaveWorkout}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Salvar Treino
              </button>
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="tactical-solid rounded-2xl p-5 space-y-3 border-l-4 border-l-cyan-500">
            <h4 className="font-heading text-lg uppercase text-cyan-400 flex items-center gap-2">
              <Brain className="w-5 h-5" /> Máquina de Mindset
            </h4>
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                max="300"
                value={cntDia}
                onChange={(e) => setCntDia(e.target.value)}
                placeholder="Dia Alvo"
                className="flex-1 px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
              />
              <button
                type="button"
                onClick={handleLoadContent}
                className="px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>

            {cntLoaded && (
              <div className="space-y-2.5 pt-2">
                <input
                  type="text"
                  value={cntTitle}
                  onChange={(e) => setCntTitle(e.target.value)}
                  placeholder="Título do Mindset"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
                />
                <textarea
                  rows={3}
                  value={cntText}
                  onChange={(e) => setCntText(e.target.value)}
                  placeholder="Frase / instrução motivacional do dia"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
                />
                <button
                  type="button"
                  onClick={handleSaveContent}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Salvar Mindset do Dia
                </button>
              </div>
            )}
          </div>

          {/* Radar de Evasão */}
          <div className="tactical-solid rounded-2xl p-5 space-y-3 border-l-4 border-l-rose-500">
            <h4 className="font-heading text-lg uppercase text-rose-400 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5" /> Tropas em Evasão (&ge; 5 dias)
            </h4>
            {metrics.desertores.length === 0 ? (
              <p className="text-xs text-emerald-400">Nenhum recruta em evasão no momento.</p>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {metrics.desertores.map((d) => {
                  const zap = d.telefone
                    ? `https://wa.me/55${d.telefone.replace(/\D/g, '')}?text=${encodeURIComponent(
                        `Fala guerreiro(a)! Notei que você parou no Dia ${d.dia_atual}. Bora voltar pra pista?`,
                      )}`
                    : 'https://wa.me/5511976239181';
                  return (
                    <div
                      key={d.id}
                      className="p-3 rounded-xl bg-slate-900/60 border border-rose-500/30 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{d.email || d.nome}</p>
                        <p className="text-[11px] text-rose-400">Congelado no Dia {d.dia_atual}</p>
                      </div>
                      <a
                        href={zap}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-bold uppercase shrink-0"
                      >
                        Resgatar
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Aviso Fixo do Comandante */}
      <div className="tactical-solid rounded-2xl p-5 space-y-3 border-l-4 border-l-blue-500">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-heading text-lg uppercase text-blue-400 flex items-center gap-2">
            <Megaphone className="w-5 h-5" /> Aviso Fixo do Comandante (Todos os Alunos)
          </h4>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={noticeActive}
              onChange={(e) => setNoticeActive(e.target.checked)}
              className="w-4 h-4 accent-blue-500 rounded"
            />
            Exibir no topo do app
          </label>
        </div>
        <input
          type="text"
          value={noticeTitle}
          onChange={(e) => setNoticeTitle(e.target.value)}
          placeholder="Titulo do comunicado"
          className="w-full px-3.5 py-2.5 rounded-xl tactical-input text-sm"
        />
        <textarea
          rows={2}
          value={noticeMsg}
          onChange={(e) => setNoticeMsg(e.target.value)}
          placeholder="Ex: Live de revisao de barra e corrida neste sabado as 10h!"
          className="w-full px-3.5 py-2.5 rounded-xl tactical-input text-sm"
        />
        <button
          type="button"
          disabled={savingNotice}
          onClick={handleSaveNotice}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
        >
          {savingNotice ? 'Salvando...' : 'Publicar Comunicado'}
        </button>
      </div>

      {/* Webhook Universal de Vendas & Monitor */}
      <div className="tactical-solid rounded-2xl p-5 space-y-4 border-l-4 border-l-amber-500">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-heading text-lg uppercase text-amber-400 flex items-center gap-2">
            <Webhook className="w-5 h-5" /> Automacao de Vendas e Monitor de Webhooks
          </h4>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Pronto para plugar
            </span>
            <button
              type="button"
              onClick={loadAdminExtras}
              className="p-2 rounded-xl tactical-subcard hover:border-amber-500/40 cursor-pointer"
              title="Atualizar logs de vendas"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingSales ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Quando o Ricardo definir a nova conta de vendas (Hotmart, Kiwify, Kirvano, Cakto, Eduzz, Greenn ou outro checkout), aponte o webhook de compras para a URL abaixo e configure os segredos (RESEND_API_KEY, EMAIL_FROM, WEBHOOK_SECRET) no Supabase:
        </p>
        <div className="flex items-center gap-2">
          <code className="flex-1 px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-emerald-300 truncate">
            {APP_CONFIG.supabaseUrl
              ? `${APP_CONFIG.supabaseUrl}/functions/v1/sales-webhook`
              : 'Configure VITE_SUPABASE_URL para exibir a URL do webhook'}
          </code>
          {APP_CONFIG.supabaseUrl && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(
                  `${APP_CONFIG.supabaseUrl}/functions/v1/sales-webhook`,
                );
                onToast('info', 'URL do webhook copiada!');
              }}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Copy className="w-3.5 h-3.5" /> Copiar
            </button>
          )}
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-800/60">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Ultimos Eventos Recebidos
          </p>
          {salesLogs.length === 0 ? (
            <p className="text-xs text-slate-400">
              Nenhum evento de compra ou reembolso registrado ainda.
            </p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {salesLogs.map((log) => {
                const badgeClass =
                  log.status === 'approved'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : log.status === 'refunded'
                      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                      : 'bg-amber-500/15 text-amber-400 border-amber-500/30';

                return (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl tactical-subcard flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">
                        {log.customer_name || 'Comprador'} ({log.customer_email || 'sem e-mail'})
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {log.platform.toUpperCase()} • {log.event_type} •{' '}
                        {new Date(log.created_at).toLocaleString('pt-BR')}
                      </p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase ${badgeClass}`}>
                      {log.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal Editar Ficha */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="tactical-solid rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-700/60">
            <div className="flex items-center justify-between">
              <h4 className="font-heading text-xl uppercase">Editar Recruta</h4>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">{editingUser.email}</p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Dia Atual (1 a 90)
                </label>
                <input
                  type="number"
                  min="1"
                  max="90"
                  value={editDia}
                  onChange={(e) => setEditDia(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Nível
                </label>
                <select
                  value={editNivel}
                  onChange={(e) => setEditNivel(e.target.value as NivelTreino)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm"
                >
                  <option value="INICIANTE">INICIANTE</option>
                  <option value="INTERMEDIARIO">INTERMEDIÁRIO</option>
                  <option value="AVANCADO">AVANÇADO</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveUser}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Salvar Ficha
            </button>

            <button
              type="button"
              onClick={() => handleClearAvatar(editingUser.id)}
              className="w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 text-xs font-bold uppercase flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ImageOff className="w-4 h-4" /> Apagar Foto de Perfil
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
