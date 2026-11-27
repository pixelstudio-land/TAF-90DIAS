import { useEffect, useState, type FormEvent } from 'react';
import { Award, Crown, Flame, Medal, Megaphone, Send, Trash2, Trophy } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { FeedPost, RankEntry, UserProfile } from '../../types/taf';
import { playLikeSound, vibrate } from '../../utils/audio';
import { Avatar } from '../ui/Avatar';

interface CommunityViewProps {
  profile: UserProfile;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function CommunityView({ profile, onToast }: CommunityViewProps) {
  const [subTab, setSubTab] = useState<'feed' | 'rank'>('feed');
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [ranking, setRanking] = useState<RankEntry[]>([]);
  const [postText, setPostText] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  const loadData = async (tab: 'feed' | 'rank') => {
    setLoading(true);
    try {
      if (tab === 'feed') {
        const list = await dataService.getFeedPosts();
        setPosts(list);
      } else {
        const list = await dataService.getRanking();
        setRanking(list);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(subTab);
  }, [subTab]);

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    const txt = postText.trim();
    if (!txt) {
      onToast('error', 'Digite sua mensagem para a tropa antes de enviar.');
      return;
    }

    setPosting(true);
    try {
      await dataService.createFeedPost(profile, txt);
      setPostText('');
      await loadData('feed');
      onToast('success', 'Mensagem transmitida no mural!');
    } catch {
      onToast('error', 'Erro ao publicar no mural.');
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (postId: string) => {
    vibrate(25);
    playLikeSound();
    const nextLikes = await dataService.likeFeedPost(postId);
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, curtidas: nextLikes } : p)),
    );
  };

  const handleDelete = async (postId: string) => {
    try {
      await dataService.deleteFeedPost(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      onToast('info', 'Postagem removida do mural.');
    } catch {
      onToast('error', 'Sem permissão para excluir esta postagem.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Switch Mural / Ranking */}
      <div className="tactical-solid rounded-2xl p-1.5 flex gap-1.5">
        <button
          type="button"
          onClick={() => setSubTab('feed')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition ${
            subTab === 'feed' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Megaphone className="w-4 h-4" /> Mural da Tropa
        </button>
        <button
          type="button"
          onClick={() => setSubTab('rank')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition ${
            subTab === 'rank' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Trophy className="w-4 h-4" /> Ranking Global
        </button>
      </div>

      {subTab === 'feed' ? (
        <div className="space-y-4">
          <form onSubmit={handlePublish} className="tactical-solid rounded-2xl p-4 space-y-3">
            <textarea
              rows={3}
              value={postText}
              onChange={(e) => setPostText(e.target.value)}
              placeholder="Compartilhe seu treino de hoje, marcas ou dúvidas com a tropa..."
              className="w-full p-3.5 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm outline-none focus:border-blue-500 resize-none"
            />
            <button
              type="submit"
              disabled={posting}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              {posting ? 'Transmitindo...' : 'Enviar para o Mural'}
            </button>
          </form>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="tactical-solid rounded-2xl p-5 h-28 animate-pulse" />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="tactical-solid rounded-2xl p-8 text-center text-sm text-slate-400">
              Nenhuma mensagem no mural ainda. Seja o primeiro guerreiro a postar!
            </div>
          ) : (
            <div className="space-y-3">
              {posts.map((post) => {
                const isVictory = post.tipo === 'missao_concluida';
                const canDelete = profile.role === 'admin' || post.user_id === profile.id;
                const dt = new Date(post.created_at);

                return (
                  <div key={post.id} className="tactical-solid rounded-2xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Avatar src={post.user_avatar} name={post.user_name} size="sm" />
                        <div>
                          <p className="text-sm font-bold">{post.user_name || 'Recruta'}</p>
                          <p className="text-[11px] text-slate-400">
                            {dt.toLocaleDateString('pt-BR')} às{' '}
                            {dt.getHours().toString().padStart(2, '0')}:
                            {dt.getMinutes().toString().padStart(2, '0')}
                          </p>
                        </div>
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(post.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          title="Excluir postagem"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <p
                      className={`text-sm leading-relaxed ${
                        isVictory
                          ? 'p-3 rounded-xl bg-emerald-500/10 border-l-2 border-emerald-500 text-emerald-300 font-medium italic'
                          : 'text-slate-200'
                      }`}
                    >
                      {isVictory && <Trophy className="w-4 h-4 inline mr-1.5 text-emerald-400" />}
                      {post.conteudo}
                    </p>

                    <div className="pt-2 border-t border-slate-800/70 flex items-center">
                      <button
                        type="button"
                        onClick={() => handleLike(post.id)}
                        className="text-xs font-semibold text-slate-400 hover:text-amber-400 flex items-center gap-1.5 cursor-pointer transition"
                      >
                        <Flame className="w-4 h-4 text-amber-400" />
                        {post.curtidas || 0} Continências
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="tactical-solid rounded-2xl p-4 h-16 animate-pulse" />
              ))}
            </div>
          ) : (
            ranking.map((entry, idx) => {
              const pos = idx + 1;
              const isTop1 = pos === 1;

              return (
                <div
                  key={entry.id ?? idx}
                  className={`tactical-solid rounded-2xl p-4 flex items-center gap-3.5 ${
                    isTop1 ? 'border-amber-500/50 bg-amber-500/10' : ''
                  }`}
                >
                  <div className="w-8 flex items-center justify-center font-heading text-lg font-bold text-slate-300">
                    {pos === 1 ? (
                      <Crown className="w-5 h-5 text-amber-400" />
                    ) : pos === 2 ? (
                      <Medal className="w-5 h-5 text-slate-300" />
                    ) : pos === 3 ? (
                      <Medal className="w-5 h-5 text-amber-600" />
                    ) : (
                      `${pos}º`
                    )}
                  </div>
                  <Avatar
                    src={entry.avatar_url}
                    name={entry.nome}
                    size="sm"
                    ringColor={isTop1 ? 'border-amber-400' : 'border-slate-600'}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">
                      {(entry.nome || 'Recruta').toUpperCase()}
                    </p>
                    <p className="text-[11px] text-slate-400">{entry.nivel || 'Em evolução'}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-heading text-xl text-blue-400 flex items-center justify-end gap-1">
                      <Award className="w-4 h-4" /> {entry.dia_atual}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-slate-400">Missões</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
