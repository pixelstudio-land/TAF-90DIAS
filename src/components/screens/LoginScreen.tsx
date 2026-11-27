import { useState, type FormEvent } from 'react';
import { Cloud, HardDrive, KeyRound, Mail, MessageCircle, ShieldCheck, User, UserCheck, UserPlus } from 'lucide-react';
import { APP_CONFIG, getSupabaseClient } from '../../lib/supabase';
import { dataService } from '../../services/dataService';
import type { DataMode, UserProfile } from '../../types/taf';

interface LoginScreenProps {
  mode: DataMode;
  canUseSupabase: boolean;
  onModeChange: (mode: DataMode) => void;
  onLoggedIn: (profile: UserProfile) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function LoginScreen({
  mode,
  canUseSupabase,
  onModeChange,
  onLoggedIn,
  onToast,
}: LoginScreenProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [recoveryHint, setRecoveryHint] = useState(false);

  const isLocalhost =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || (!isCreating && !password.trim())) {
      onToast('error', 'Preencha seu e-mail e senha para entrar.');
      return;
    }

    setLoading(true);
    try {
      const profile = isCreating
        ? await dataService.registerLocalUser(nome, email)
        : await dataService.login(email, password);
      onToast('success', `Bem-vindo ao QG, ${profile.nome.split(' ')[0]}!`);
      onLoggedIn(profile);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Falha ao autenticar.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      onToast('info', 'Digite seu e-mail acima primeiro para recuperar a senha.');
      return;
    }
    const sb = getSupabaseClient();
    if (!sb) {
      setRecoveryHint(true);
      return;
    }
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });
    if (error) {
      setRecoveryHint(true);
      onToast(
        'info',
        'Envio automatico de e-mail indisponivel no momento. Use o suporte pelo WhatsApp abaixo.',
      );
    } else {
      setRecoveryHint(false);
      onToast('success', 'Link de redefinicao enviado para o seu e-mail.');
    }
  };

  const handleQuickDemo = async (role: 'user' | 'admin') => {
    setLoading(true);
    try {
      const profile = await dataService.loginLocalDemo(role);
      onModeChange('local');
      onToast(
        'info',
        role === 'admin'
          ? 'Modo Local ativo: Mestre Ricardo (Admin).'
          : 'Modo Local ativo: Recruta Demo.',
      );
      onLoggedIn(profile);
    } finally {
      setLoading(false);
    }
  };

  const whatsappRecoveryLink = `https://wa.me/${APP_CONFIG.loginSupportWhatsapp}?text=${encodeURIComponent(
    `Ola! Preciso redefinir minha senha de acesso no Protocolo TAF 90 Dias. Meu e-mail: ${email.trim() || '(informar e-mail)'}`,
  )}`;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl ambient-blob pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-cyan-500/20 blur-3xl ambient-blob pointer-events-none" />

      <div className="w-full max-w-md relative z-10 space-y-4">
        {canUseSupabase && isLocalhost && (
          <div className="tactical-card rounded-2xl p-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onModeChange('supabase')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                mode === 'supabase'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-400'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              Banco Online
            </button>
            <button
              type="button"
              onClick={() => onModeChange('local')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                mode === 'local'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5" />
              Teste Local
            </button>
          </div>
        )}

        <div className="tactical-card rounded-3xl overflow-hidden shadow-2xl">
          <div className="relative h-32 w-full overflow-hidden bg-slate-950">
            <img
              src="./images/hero.png"
              alt="Protocolo TAF"
              className="w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />
            <div className="absolute inset-0 flex items-center justify-center gap-3 px-6">
              <img
                src="./images/icon-192.png"
                alt="Brasao Protocolo TAF"
                className="w-14 h-14 rounded-2xl border border-blue-400/40 shadow-lg bg-slate-900/70 p-1"
              />
              <div>
                <span className="text-[10px] tracking-[0.3em] text-blue-300 font-semibold uppercase block">
                  PROTOCOLO
                </span>
                <h1 className="font-heading text-4xl font-bold tracking-wider leading-none text-white">
                  TAF 90 DIAS
                </h1>
                <p className="text-xs text-slate-200 mt-0.5">Do Zero a Aprovacao</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {isCreating && mode === 'local' && (
              <div>
                <label className="text-[11px] font-bold tracking-wider uppercase text-slate-400 flex items-center gap-1.5 mb-1.5">
                  <User className="w-3.5 h-3.5 text-blue-400" /> Nome de Guerra
                </label>
                <input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Soldado Silva"
                  required
                  className="w-full px-4 py-3 rounded-xl tactical-input text-sm outline-none focus:border-blue-500 transition"
                />
              </div>
            )}

            <div>
              <label className="text-[11px] font-bold tracking-wider uppercase text-slate-400 flex items-center gap-1.5 mb-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-400" /> E-mail
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full px-4 py-3 rounded-xl tactical-input text-sm outline-none focus:border-blue-500 transition"
              />
            </div>

            {!isCreating && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold tracking-wider uppercase text-slate-400 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-blue-400" /> Senha
                  </label>
                  {mode === 'supabase' && (
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-[11px] text-blue-400 hover:underline cursor-pointer"
                    >
                      Esqueci a senha
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-4 py-3 rounded-xl tactical-input text-sm outline-none focus:border-blue-500 transition"
                />
              </div>
            )}

            {recoveryHint && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                <p className="text-xs leading-relaxed">
                  O disparo automatico de recuperacao depende de um e-mail valido e SMTP ativo. Voce pode solicitar sua nova senha direto no suporte:
                </p>
                <a
                  href={whatsappRecoveryLink}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Pedir redefinicao no WhatsApp
                </a>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-heading text-base tracking-widest uppercase font-bold shadow-lg shadow-blue-500/25 transition disabled:opacity-60 cursor-pointer"
            >
              {loading
                ? 'Autenticando...'
                : isCreating
                  ? 'Iniciar Protocolo'
                  : 'Entrar no Quartel'}
            </button>

            {mode === 'local' && (
              <button
                type="button"
                onClick={() => setIsCreating((v) => !v)}
                className="w-full py-2 text-xs font-semibold text-blue-400 hover:underline flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                {isCreating ? 'Ja tenho acesso local' : 'Criar perfil local de teste'}
              </button>
            )}

            {(isLocalhost || mode === 'local') && (
              <div className="pt-3 border-t border-slate-700/40 space-y-2">
                <p className="text-[11px] text-center text-slate-400">
                  Acesso Rapido Local (somente na sua maquina)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickDemo('user')}
                    disabled={loading}
                    className="py-2 px-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Demo Recruta
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemo('admin')}
                    disabled={loading}
                    className="py-2 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Demo Admin
                  </button>
                </div>
              </div>
            )}

            <p className="text-center text-xs text-slate-400 pt-1">
              Problemas no acesso?{' '}
              <a
                href={`https://wa.me/${APP_CONFIG.loginSupportWhatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="text-emerald-400 font-semibold hover:underline"
              >
                Falar com Suporte
              </a>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
