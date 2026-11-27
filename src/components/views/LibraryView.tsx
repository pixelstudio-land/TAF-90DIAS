import { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, Dumbbell, FileText, GraduationCap, Search, Video } from 'lucide-react';
import { EXERCISE_GUIDE, THEORY_LESSONS } from '../../data/exercises';

export function LibraryView() {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'theory' | 'exercises'>('theory');
  const [openId, setOpenId] = useState<string | null>(null);

  const filteredTheory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return THEORY_LESSONS.filter(
      (l) =>
        !q ||
        l.title.toLowerCase().includes(q) ||
        l.subtitle.toLowerCase().includes(q),
    );
  }, [search]);

  const exerciseEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.entries(EXERCISE_GUIDE).filter(
      ([name, info]) =>
        !q ||
        name.toLowerCase().includes(q) ||
        info.desc.toLowerCase().includes(q) ||
        info.category.toLowerCase().includes(q),
    );
  }, [search]);

  return (
    <div className="space-y-5">
      {/* Banner Manual PDF */}
      <div className="tactical-solid rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 border-l-4 border-l-blue-500">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-heading text-lg uppercase">Manual Oficial em PDF</h3>
            <p className="text-xs text-slate-400">
              Preparação Física para o TAF: Do Zero à Aprovação
            </p>
          </div>
        </div>
        <a
          href="./docs/Preparacao-Fisica-para-o-TAF-Do-Zero-a-Aprovacao.pdf"
          target="_blank"
          rel="noreferrer"
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold uppercase tracking-wider"
        >
          Abrir PDF
        </a>
      </div>

      {/* Busca + Abas */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar aula ou mecânica de exercício..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl tactical-solid text-sm outline-none focus:border-blue-500"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('theory');
              setOpenId(null);
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${tab === 'theory' ? 'bg-blue-600 text-white' : 'tactical-solid text-slate-400'
              }`}
          >
            <GraduationCap className="w-4 h-4" /> Aulas de Base
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('exercises');
              setOpenId(null);
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${tab === 'exercises' ? 'bg-blue-600 text-white' : 'tactical-solid text-slate-400'
              }`}
          >
            <Dumbbell className="w-4 h-4" /> Enciclopédia
          </button>
        </div>
      </div>

      {tab === 'theory' ? (
        <div className="space-y-3">
          {filteredTheory.map((lesson) => {
            const isOpen = openId === lesson.id;
            return (
              <div key={lesson.id} className="tactical-solid rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : lesson.id)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{lesson.title}</p>
                      <p className="text-xs text-slate-400">{lesson.subtitle}</p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''
                      }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4">
                    <div className="aspect-video rounded-xl overflow-hidden bg-black">
                      <iframe
                        src={lesson.panda_url}
                        title={lesson.title}
                        className="w-full h-full border-0"
                        allowFullScreen
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {exerciseEntries.map(([name, info]) => {
            const isOpen = openId === name;
            return (
              <div key={name} className="tactical-solid rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : name)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-[10px] font-bold uppercase text-cyan-400">
                      {info.category}
                    </span>
                    <span className="font-semibold text-sm">Mecânica: {name}</span>
                  </div>
                  <span className="flex items-center gap-2 text-xs text-blue-400">
                    {info.panda_url && <Video className="w-3.5 h-3.5" />}
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </span>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 space-y-3 border-t border-slate-800/70 pt-3">
                    <p className="text-xs text-slate-300 leading-relaxed">{info.desc}</p>
                    {info.panda_url && (
                      <div className="aspect-video rounded-xl overflow-hidden bg-black">
                        <iframe
                          src={info.panda_url}
                          title={name}
                          className="w-full h-full border-0"
                          allowFullScreen
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
