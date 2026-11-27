import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Compass,
  KeyRound,
  LogOut,
  Moon,
  Shield,
  Sun,
  Target,
  User,
  Users,
} from 'lucide-react';
import { LoginScreen } from './components/screens/LoginScreen';
import { OnboardingScreen } from './components/screens/OnboardingScreen';
import { Avatar } from './components/ui/Avatar';
import { ConfirmModal } from './components/ui/ConfirmModal';
import { ToastContainer, type ToastMessage } from './components/ui/ToastContainer';
import { AdminView } from './components/views/AdminView';
import { CalendarView } from './components/views/CalendarView';
import { CommunityView } from './components/views/CommunityView';
import { LibraryView } from './components/views/LibraryView';
import { MissionView } from './components/views/MissionView';
import { ProfileView } from './components/views/ProfileView';
import { ToolsView } from './components/views/ToolsView';
import { getSupabaseClient } from './lib/supabase';
import { dataService } from './services/dataService';
import type { AppTab, DataMode, UserProfile } from './types/taf';
import { getMilitaryRank } from './utils/score';

export function App() {
  const [mode, setMode] = useState<DataMode>(() => dataService.getMode());
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    localStorage.getItem('taf_theme') === 'light' ? 'light' : 'dark',
  );
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [booting, setBooting] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>('mission');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  // Modal de redefinicao de senha ao abrir link de recuperacao
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    localStorage.setItem('taf_theme', theme);
  }, [theme]);

  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb) return;
    const { data: sub } = sb.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryOpen(true);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setBooting(true);
    dataService
      .getCurrentProfile()
      .then((p) => {
        setProfile(p);
        if (p?.role === 'admin') setActiveTab('admin');
        else setActiveTab('mission');
      })
      .finally(() => setBooting(false));
  }, [mode]);

  const handleModeChange = (nextMode: DataMode) => {
    dataService.switchMode(nextMode);
    setMode(nextMode);
  };

  const handleLogout = async () => {
    setLogoutConfirmOpen(false);
    await dataService.logout();
    setProfile(null);
    pushToast('info', 'Voce saiu do Quartel.');
  };

  const handleRecoverySave = async () => {
    if (newPassword.trim().length < 6) {
      pushToast('error', 'A nova senha precisa ter no minimo 6 caracteres.');
      return;
    }
    const sb = getSupabaseClient();
    if (!sb) return;
    setSavingPassword(true);
    const { error } = await sb.auth.updateUser({ password: newPassword.trim() });
    setSavingPassword(false);
    if (error) {
      pushToast('error', error.message || 'Erro ao atualizar a senha.');
      return;
    }
    setRecoveryOpen(false);
    setNewPassword('');
    pushToast('success', 'Senha atualizada com sucesso!');
  };

  if (booting) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <img
          src="./images/icon-192.png"
          alt="Protocolo TAF"
          className="w-16 h-16 rounded-2xl animate-pulse"
        />
        <p className="font-heading text-lg tracking-widest uppercase text-slate-400">
          Carregando Quartel...
        </p>
      </div>
    );
  }

  if (!profile) {
    return (
      <>
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
        <LoginScreen
          mode={mode}
          canUseSupabase={dataService.canUseSupabase()}
          onModeChange={handleModeChange}
          onLoggedIn={(p) => {
            setProfile(p);
            setActiveTab(p.role === 'admin' ? 'admin' : 'mission');
          }}
          onToast={pushToast}
        />
      </>
    );
  }

  if (profile.role !== 'admin' && !profile.nivel) {
    return (
      <>
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
        <OnboardingScreen
          profile={profile}
          onComplete={(updated) => setProfile(updated)}
          onToast={pushToast}
        />
      </>
    );
  }

  const navItems: Array<{ id: AppTab; label: string; icon: typeof Target }> = [
    { id: 'mission', label: 'Missao', icon: Target },
    { id: 'calendar', label: '90 Dias', icon: CalendarDays },
    { id: 'library', label: 'Aulas', icon: BookOpen },
    { id: 'community', label: 'Tropa', icon: Users },
    { id: 'tools', label: 'Ferramentas', icon: Compass },
    { id: 'profile', label: 'Perfil', icon: User },
    ...(profile.role === 'admin' ? [{ id: 'admin' as AppTab, label: 'Admin', icon: Shield }] : []),
  ];

  const rank = getMilitaryRank(profile.dia_atual);

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />

      {/* Sidebar Desktop */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 tactical-card border-r border-slate-800/60 p-5 justify-between z-30">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <img
              src="./images/icon-192.png"
              alt="Logo TAF"
              className="w-10 h-10 rounded-xl border border-blue-500/40"
            />
            <div>
              <h1 className="font-heading text-xl font-bold tracking-wider leading-none">
                PROTOCOLO TAF
              </h1>
              <span className="text-[10px] text-slate-400 uppercase tracking-widest">
                90 Dias • v2.0
              </span>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                      : 'text-slate-400 hover:bg-blue-500/10'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-800/60 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            className="flex-1 py-2.5 rounded-xl tactical-solid text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer hover:border-blue-500/40"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}
          </button>
          <button
            type="button"
            onClick={() => setLogoutConfirmOpen(true)}
            className="p-2.5 rounded-xl tactical-solid text-rose-400 hover:bg-rose-500/10 cursor-pointer"
            title="Sair"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Conteudo Principal */}
      <div className="flex-1 md:pl-64 pb-24 md:pb-10">
        <header className="sticky top-0 z-20 tactical-card border-b border-slate-800/60 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <Avatar src={profile.avatar_url} name={profile.nome} size="sm" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-heading text-base uppercase font-bold tracking-wide">
                  {profile.nome.split(' ')[0]}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${rank.badgeStyle}`}
                >
                  {profile.role === 'admin' ? 'OFICIAL ADMIN' : rank.label}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {mode === 'local'
                  ? 'Modo Local (Teste Offline)'
                  : profile.role === 'admin'
                    ? 'Painel de Comando'
                    : `Dia ${profile.dia_atual} de 90`}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="w-9 h-9 rounded-full tactical-solid flex items-center justify-center cursor-pointer"
              aria-label="Alternar tema"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(true)}
              className="w-9 h-9 rounded-full tactical-solid text-rose-400 flex items-center justify-center cursor-pointer"
              aria-label="Sair"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="max-w-5xl mx-auto p-4 sm:p-8">
          {activeTab === 'mission' && (
            <MissionView
              profile={profile}
              onProfileUpdate={setProfile}
              onNavigate={setActiveTab}
              onToast={pushToast}
            />
          )}
          {activeTab === 'calendar' && <CalendarView profile={profile} />}
          {activeTab === 'library' && <LibraryView />}
          {activeTab === 'community' && (
            <CommunityView profile={profile} onToast={pushToast} />
          )}
          {activeTab === 'tools' && <ToolsView profile={profile} onToast={pushToast} />}
          {activeTab === 'profile' && (
            <ProfileView
              profile={profile}
              mode={mode}
              onProfileUpdate={setProfile}
              onToast={pushToast}
            />
          )}
          {activeTab === 'admin' && profile.role === 'admin' && (
            <AdminView onToast={pushToast} />
          )}
        </main>
      </div>

      {/* Bottom Tab Bar Mobile */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 tactical-card border-t border-slate-800/70 px-2 py-1.5 flex items-center justify-around">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-0.5 py-1.5 px-2.5 rounded-xl text-[10px] font-semibold cursor-pointer ${
                active ? 'text-blue-400' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
        {profile.role === 'admin' && (
          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className={`flex flex-col items-center gap-0.5 py-1.5 px-2.5 rounded-xl text-[10px] font-semibold cursor-pointer ${
              activeTab === 'admin' ? 'text-amber-400' : 'text-slate-400'
            }`}
          >
            <Shield className="w-5 h-5" />
            <span>Admin</span>
          </button>
        )}
      </nav>

      <ConfirmModal
        open={logoutConfirmOpen}
        title="Desconectar do Quartel"
        message="Deseja encerrar sua sessao neste dispositivo?"
        confirmLabel="Sair"
        danger
        onConfirm={handleLogout}
        onCancel={() => setLogoutConfirmOpen(false)}
      />

      {recoveryOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="tactical-solid rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-5 h-5 text-blue-400" />
              <h3 className="font-heading text-xl uppercase">Definir Nova Senha</h3>
            </div>
            <p className="text-xs text-slate-400">
              Escolha sua nova senha de acesso (minimo 6 caracteres).
            </p>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nova senha"
              className="w-full px-4 py-3 rounded-xl tactical-input text-sm outline-none"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRecoveryOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={savingPassword}
                onClick={handleRecoverySave}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold uppercase cursor-pointer"
              >
                {savingPassword ? 'Salvando...' : 'Salvar Senha'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
