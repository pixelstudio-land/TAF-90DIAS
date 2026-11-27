import type { DailyContent, FeedPost, NivelTreino, TafAssessment, UserProfile, Workout, WorkoutLog } from '../types/taf';

export interface ExerciseInfo {
  desc: string;
  panda_url: string;
  category: 'Força' | 'Core' | 'Cardio' | 'Técnica';
}

export const EXERCISE_GUIDE: Record<string, ExerciseInfo> = {
  Stiff: {
    desc: 'Pés na largura dos ombros. Flexione levemente os joelhos e desça o tronco reto empurrando o quadril para trás. Sinta a posterior da coxa.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=ecfe5e0e-c33f-48f9-96b2-d43ad2c697ef',
    category: 'Força',
  },
  Respiração: {
    desc: 'Exercício Técnico: aplique as táticas de respiração bilateral para melhorar a oxigenação sistêmica nas provas longas.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=3f1445e8-646f-4b59-8f52-25cd6453d698',
    category: 'Técnica',
  },
  Prancha: {
    desc: 'Apoie os antebraços e as pontas dos pés no chão. Mantenha o corpo reto como uma tábua, contraindo forte o abdômen e glúteos.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=0f1f214e-a4a8-475a-ad88-152757559bc0',
    category: 'Core',
  },
  Ponte: {
    desc: 'Deitado, joelhos dobrados, pés fixos no chão. Eleve o quadril acionando glúteos e abdômen até formar uma linha reta.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=ad6d3467-30e4-46a5-ac31-cd723205dd7e',
    category: 'Força',
  },
  'Dead Bug': {
    desc: 'Deitado com as costas planas no chão. Estique braço e perna opostos lentamente sem tirar a lombar do chão. O abdômen deve ficar blindado.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=8d39c7e4-3a21-452d-a834-c68333c3bc9f',
    category: 'Core',
  },
  Afundo: {
    desc: 'Mantenha o tronco ereto, abdômen contraído. Dê o passo e afunde até o joelho de trás quase tocar no chão.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=021e5428-9295-4374-a295-ec44bee084c7',
    category: 'Força',
  },
  Flexão: {
    desc: 'Mãos alinhadas com os ombros. Corpo em prancha total. Desça o peito o mais próximo possível do chão.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=b7dd4c41-61e7-413d-b0e6-0200b6206cc2',
    category: 'Força',
  },
  Barra: {
    desc: 'Pegada pronada. Inicie 100% estendido. Suba até as clavículas encostarem ou o queixo passar da barra.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=5efde728-906e-4e7a-be24-e46fea6b4b41',
    category: 'Força',
  },
  Abdominal: {
    desc: 'Estilo Remador. Deitado, corpo reto. Suba flexionando joelhos e tronco ao mesmo tempo.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=b0b4d111-3e3f-45da-a471-61b4acb464a5',
    category: 'Core',
  },
  Abs: {
    desc: 'Estilo Remador. Deitado, corpo reto. Suba flexionando joelhos e tronco ao mesmo tempo.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=b0b4d111-3e3f-45da-a471-61b4acb464a5',
    category: 'Core',
  },
  Corrida: {
    desc: 'Tronco ereto, ombros relaxados. Concentre na passada constante e controle de pace.',
    panda_url: '',
    category: 'Cardio',
  },
  Agachamento: {
    desc: 'Pés na largura dos ombros. Peso no calcanhar. Desça 90 graus mantendo o peito aberto.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=dd754e0e-3151-4f08-ad0f-ef45708539fd',
    category: 'Força',
  },
  Burpee: {
    desc: 'Modo Tático Militar. Deite com o peito no chão por completo. Subida explosiva com salto.',
    panda_url: '',
    category: 'Cardio',
  },
  Natação: {
    desc: 'Foco na braçada técnica (crawl). Finalize todo o movimento puxando a água.',
    panda_url: '',
    category: 'Cardio',
  },
  Isometria: {
    desc: 'Sustentação estática na barra. Mantenha o queixo acima da linha da barra pelo máximo de tempo travando o core.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=19466e14-9e48-4358-b892-e2d1b4b03373',
    category: 'Força',
  },
  Remada: {
    desc: 'Remada Curvada com tração forte. Incline o tronco com joelhos levemente flexionados, puxe a carga rumo ao umbigo.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=612b180a-f324-413e-8568-3cbdab82b08a',
    category: 'Força',
  },
  Supino: {
    desc: 'Mecânica de empurre peitoral. Contração abdominal e base firme com os pés, estabilizando os ombros.',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=ecd99f54-a1fe-4cdf-a1fb-bd7a43c13590',
    category: 'Força',
  },
};

export interface LessonItem {
  id: string;
  title: string;
  subtitle: string;
  panda_url: string;
  duration?: string;
}

export const THEORY_LESSONS: LessonItem[] = [
  {
    id: 't1',
    title: '1. A Forja do Protocolo TAF',
    subtitle: 'Mentalidade operacional e visão geral dos 90 dias',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=47996200-cb78-491a-bd8f-7e19be96b912',
  },
  {
    id: 't2',
    title: '2. Avaliação Técnica',
    subtitle: 'Como medir seu ponto de partida sem lesões',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=63ab45e1-87c2-46b0-847b-f3bb91e7b4b5',
  },
  {
    id: 't3',
    title: '3. Introdução e Organização',
    subtitle: 'Rotina semanal, recuperação e controle de carga',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=45f26c65-63dd-4fa6-994f-0dc81e83e15e',
  },
  {
    id: 't4',
    title: '4. O que Realmente Traz o Progresso',
    subtitle: 'Constância, sobrecarga progressiva e sono',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=d67df0d8-c759-4020-9733-57cb80b583bf',
  },
  {
    id: 't5',
    title: '5. Primeira Semana (Fase Iniciante)',
    subtitle: 'Adaptação neuromuscular e técnica limpa',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=e80d917d-2656-484d-a051-15d4f4a11e50',
  },
  {
    id: 't6',
    title: '6. Programação e Estrutura dos Treinos',
    subtitle: 'Como funciona o microciclo de 6 dias + descanso',
    panda_url: 'https://player-vz-7bedc2f5-98b.tv.pandavideo.com.br/embed/?v=bd6b0f71-8bc6-4ad7-8a97-fefa3ca1d142',
  },
];

export const DEFAULT_QUOTES = [
  'A disciplina é a distância entre o que você tem e o que você quer.',
  'Sob pressão, você não se eleva à ocasião, você afunda até o nível do seu treinamento.',
  'A dor é a fraqueza saindo do corpo.',
  'O edital não pergunta se você estava cansado no dia do treino.',
  'Consistência vence intensidade esporádica todas as vezes.',
];

const STANDARD_WARMUP = [
  {
    fase: 1,
    titulo: 'Fase 1 (05:00): Trote Leve',
    exercicios: ['Caminhada ou trote leve constante.'],
  },
  {
    fase: 2,
    titulo: 'Fase 2 (05:00): Loop de Mobilidade',
    exercicios: [
      'Repita em loop o máximo possível até zerar o cronômetro:',
      '10 rotações de cada articulação.',
      '10 agachamentos.',
      '10 polichinelos.',
      '10 rotações de tronco.',
    ],
  },
];

export const DEFAULT_WORKOUTS: Workout[] = [
  // INICIANTE
  {
    id: 'wk-ini-1',
    nivel: 'INICIANTE',
    dia: 1,
    titulo: 'Adaptação Técnica I',
    foco: 'Técnica e Hábito',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Barra Fixa: 5 a 8 repetições negativas (segura descida 5s)',
      'Flexão de Braço: 4 séries com mínimo de 8 reps',
      'Natação: 4x25m crawl leve para recuperação ativa',
    ],
  },
  {
    id: 'wk-ini-2',
    nivel: 'INICIANTE',
    dia: 2,
    titulo: 'Fortalecimento Base',
    foco: 'Tônus de Inferiores',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Afundo: 3x12 cada perna',
      'Agachamento: Isometria 3x30s na parede',
      'Ponte: Elevação Pélvica 3x15',
    ],
  },
  {
    id: 'wk-ini-3',
    nivel: 'INICIANTE',
    dia: 3,
    titulo: 'Resistência Leve',
    foco: 'Respiração e Cadência',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Corrida: 800m leve + 4 tiros de 100m com 30s descanso',
      'Abs Remador: 4x15',
    ],
  },
  {
    id: 'wk-ini-4',
    nivel: 'INICIANTE',
    dia: 4,
    titulo: 'Fortalecimento Superiores',
    foco: 'Resistência Localizada',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Burpee (sem salto): 3x10',
      'Dead Bug: 3x20 alternados',
      'Remada Curvada com peso leve: 4x12',
    ],
  },
  {
    id: 'wk-ini-5',
    nivel: 'INICIANTE',
    dia: 5,
    titulo: 'Endurance Tática',
    foco: 'Resistência Geral',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Corrida: 1.5km ritmo constante',
      'Flexão de Braço (com joelhos) 3x Máx',
      'Isometria na Barra: 3x Máximo tempo possível',
    ],
  },
  {
    id: 'wk-ini-6',
    nivel: 'INICIANTE',
    dia: 6,
    titulo: 'Core e Recuperação',
    foco: 'Núcleo e Mobilidade',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Abs Remador (Teste): Máx em 1 minuto',
      'Prancha Tática: 3x 45s',
      'Stiff com peso corporal ou mochila leve: 4x15',
    ],
  },

  // INTERMEDIARIO
  {
    id: 'wk-int-1',
    nivel: 'INTERMEDIARIO',
    dia: 1,
    titulo: 'Volume e Cadência',
    foco: 'Aumento Progressivo',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Barra Fixa: 3 séries de 6 reps com pausa 3s no meio da subida',
      'Flexão de Braço: 4x15 execução rápida',
      'Natação: 6x25m focado em braçada longa',
    ],
  },
  {
    id: 'wk-int-2',
    nivel: 'INTERMEDIARIO',
    dia: 2,
    titulo: 'Explosão e Agilidade',
    foco: 'Potência Inferior',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Agachamento com Salto: 4x15',
      'Afundo Reverso: 3x12',
      'Agilidade: Zigue-zague entre cones e Deslocamento Lateral (5 min)',
    ],
  },
  {
    id: 'wk-int-3',
    nivel: 'INTERMEDIARIO',
    dia: 3,
    titulo: 'Resistência Extrema EMOM',
    foco: 'Sobrevivência',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Circuito EMOM 12min (A cada minuto feche): 10 flexões, 15 abs e 150m corrida',
      'Recuperação ativa com caminhada leve 2min',
    ],
  },
  {
    id: 'wk-int-4',
    nivel: 'INTERMEDIARIO',
    dia: 4,
    titulo: 'Fortalecimento Costas e Peito',
    foco: 'Volume de Supino',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Supino / Flexão fechada: 4x12',
      'Remada Curvada (carga moderada): 4x15',
      'Dead Bug: 4x20',
    ],
  },
  {
    id: 'wk-int-5',
    nivel: 'INTERMEDIARIO',
    dia: 5,
    titulo: 'Resistência de Ladeira',
    foco: 'Cardio Intenso',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Barra Fixa: 4x Máx',
      'Burpee: 4x15 reps',
      'Corrida de Ladeira/Inclinação: 4 tiros de 30s subindo',
    ],
  },
  {
    id: 'wk-int-6',
    nivel: 'INTERMEDIARIO',
    dia: 6,
    titulo: 'Simulado Tático Reduzido',
    foco: 'Preparação Mental',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Simulado: Corrida 1.5km ritmo de prova',
      'Abs Remador: Máx em 1 minuto',
      'Flexão de Braço: Máx em 1 minuto',
    ],
  },

  // AVANCADO
  {
    id: 'wk-ava-1',
    nivel: 'AVANCADO',
    dia: 1,
    titulo: 'Sobrecarga Militar',
    foco: "Força Extra e Tiros d'água",
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Barra Fixa: 4x8 com carga extra (ou colete)',
      'Flexão Pliométrica (bater palmas): 4x12',
      'Natação: 8x25m tiro de velocidade',
    ],
  },
  {
    id: 'wk-ava-2',
    nivel: 'AVANCADO',
    dia: 2,
    titulo: 'Potência Pura Base',
    foco: 'Pliometria Inferior',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Agachamento Búlgaro pesado: 4x10',
      'Afundo Pliométrico (com salto duplo): 4x12',
      'Potência Superior: Arremesso de Medicine Ball 3x15 (ou Supino explosivo)',
    ],
  },
  {
    id: 'wk-ava-3',
    nivel: 'AVANCADO',
    dia: 3,
    titulo: 'Tiros de 400m',
    foco: 'Ritmo de Edital',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Corrida Tática: 5 tiros de 400m no ritmo alvo do edital (40s desc)',
      'Abs Remador acelerado: 4x40',
      'Burpee Militar Completo: 3x15',
    ],
  },
  {
    id: 'wk-ava-4',
    nivel: 'AVANCADO',
    dia: 4,
    titulo: 'Edital Superior',
    foco: 'Máximo Desgaste',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Simulado de Flexão: 1 Minuto',
      'Burpee: 4x20 Completos',
      'Barra Fixa com pegada variada: 4x Máx',
    ],
  },
  {
    id: 'wk-ava-5',
    nivel: 'AVANCADO',
    dia: 5,
    titulo: 'Super Circuito da Morte',
    foco: 'Intensidade Máxima',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Super Circuito (2 rounds): Tiro 100m, Max Flexões e Max Barras (sem pausa)',
      'Corrida: 2km contínuos no ritmo letal do TAF',
    ],
  },
  {
    id: 'wk-ava-6',
    nivel: 'AVANCADO',
    dia: 6,
    titulo: 'SIMULADO OFICIAL DE PROVA',
    foco: 'Condições Exatas do Edital',
    aquecimento: STANDARD_WARMUP,
    principal: [
      'Realize a prova completa do seu Edital TAF sem intervalos extras',
      'Foque na contagem cronometrada com um fiscal',
      'Recuperação: Crioterapia (banho gelado e pernas pro alto) e hiper-hidratação',
    ],
  },
];

export const DEFAULT_DAILY_CONTENTS: DailyContent[] = [
  { dia: 1, mindset_titulo: 'Dia Zero da Forja', mindset_texto: 'A disciplina é a distância entre o que você tem e o que você quer.' },
  { dia: 2, mindset_titulo: 'Tônus de Guerra', mindset_texto: 'Não negocie com a preguiça. Cumpra a ordem do dia.' },
  { dia: 3, mindset_titulo: 'Cadência Constante', mindset_texto: 'Sob pressão, você não se eleva à ocasião, você afunda até o nível do seu treinamento.' },
  { dia: 4, mindset_titulo: 'Resistência Blindada', mindset_texto: 'Cada repetição difícil é um concorrente ficando para trás.' },
  { dia: 5, mindset_titulo: 'Foco no Edital', mindset_texto: 'A dor é a fraqueza saindo do corpo.' },
];

export function createDemoSeedData(): {
  profiles: UserProfile[];
  workouts: Workout[];
  dailyContents: DailyContent[];
  feedPosts: FeedPost[];
  workoutLogs: WorkoutLog[];
  assessments: TafAssessment[];
} {
  const now = Date.now();
  const isoDaysAgo = (days: number) => new Date(now - days * 86400000).toISOString();
  const dateDaysAgo = (days: number) => isoDaysAgo(days).split('T')[0];

  const demoUser: UserProfile = {
    id: 'local-recruta-001',
    email: 'recruta@taf90.local',
    nome: 'Soldado Silva',
    nivel: 'INTERMEDIARIO',
    dia_atual: 12,
    ultimo_treino: dateDaysAgo(1),
    role: 'user',
    device_id: null,
    avatar_url: null,
    telefone: '11999990001',
    created_at: isoDaysAgo(12),
  };

  const adminUser: UserProfile = {
    id: 'local-admin-001',
    email: 'mestrericardo@taf90.com.br',
    nome: 'Mestre Ricardo',
    nivel: 'AVANCADO',
    dia_atual: 90,
    ultimo_treino: dateDaysAgo(0),
    role: 'admin',
    device_id: null,
    avatar_url: null,
    telefone: '11976239181',
    created_at: isoDaysAgo(90),
  };

  const peerProfiles: UserProfile[] = [
    {
      id: 'local-peer-001',
      email: 'cabomartins@taf90.local',
      nome: 'Cabo Martins',
      nivel: 'AVANCADO',
      dia_atual: 48,
      ultimo_treino: dateDaysAgo(0),
      role: 'user',
      device_id: null,
      avatar_url: null,
      telefone: '11988881111',
      created_at: isoDaysAgo(48),
    },
    {
      id: 'local-peer-002',
      email: 'sargentolima@taf90.local',
      nome: 'Sargento Lima',
      nivel: 'AVANCADO',
      dia_atual: 64,
      ultimo_treino: dateDaysAgo(0),
      role: 'user',
      device_id: null,
      avatar_url: null,
      telefone: '11988882222',
      created_at: isoDaysAgo(64),
    },
    {
      id: 'local-peer-003',
      email: 'alunocosta@taf90.local',
      nome: 'Recruta Costa',
      nivel: 'INICIANTE',
      dia_atual: 6,
      ultimo_treino: dateDaysAgo(7),
      role: 'user',
      device_id: null,
      avatar_url: null,
      telefone: '11988883333',
      created_at: isoDaysAgo(14),
    },
  ];

  const workoutLogs: WorkoutLog[] = Array.from({ length: 11 }, (_, idx) => {
    const dia = idx + 1;
    const cycleDay = ((dia - 1) % 7) + 1;
    const wk = DEFAULT_WORKOUTS.find((w) => w.nivel === 'INTERMEDIARIO' && w.dia === cycleDay);
    return {
      id: `log-demo-${dia}`,
      user_id: demoUser.id,
      dia,
      nivel: 'INTERMEDIARIO' as NivelTreino,
      titulo: cycleDay === 7 ? 'Domingo de Recuperação' : wk?.titulo ?? `Missão #${dia}`,
      duration_sec: cycleDay === 7 ? 0 : 2100 + idx * 90,
      completed_at: isoDaysAgo(12 - dia),
    };
  });

  const assessments: TafAssessment[] = [
    {
      id: 'taf-1',
      user_id: demoUser.id,
      dia_referencia: 1,
      flexoes: 18,
      abdominais: 26,
      barra: 3,
      corrida_min: 13.4,
      pontuacao: 120,
      aprovado: false,
      recorded_at: isoDaysAgo(11),
    },
    {
      id: 'taf-2',
      user_id: demoUser.id,
      dia_referencia: 7,
      flexoes: 24,
      abdominais: 33,
      barra: 5,
      corrida_min: 12.1,
      pontuacao: 159,
      aprovado: false,
      recorded_at: isoDaysAgo(5),
    },
    {
      id: 'taf-3',
      user_id: demoUser.id,
      dia_referencia: 11,
      flexoes: 29,
      abdominais: 39,
      barra: 7,
      corrida_min: 11.2,
      pontuacao: 211,
      aprovado: false,
      recorded_at: isoDaysAgo(1),
    },
  ];

  const feedPosts: FeedPost[] = [
    {
      id: 'post-1',
      user_id: 'local-peer-002',
      user_name: 'Sargento Lima',
      user_avatar: null,
      conteudo: 'Missão #63 finalizada na chuva! Baixei 22 segundos no tiro de 400m. Selva!',
      tipo: 'missao_concluida',
      curtidas: 14,
      created_at: isoDaysAgo(0),
    },
    {
      id: 'post-2',
      user_id: 'local-peer-001',
      user_name: 'Cabo Martins',
      user_avatar: null,
      conteudo: 'Dica para quem sofre na barra fixa: segurem 5 segundos na descida negativa como o Mestre ensinou. Já subi de 2 para 7 barras.',
      tipo: 'normal',
      curtidas: 9,
      created_at: isoDaysAgo(1),
    },
    {
      id: 'post-3',
      user_id: demoUser.id,
      user_name: 'Soldado Silva',
      user_avatar: null,
      conteudo: 'O Recruta encerrou sua missão e marchou para o Dia 11. Honra!',
      tipo: 'missao_concluida',
      curtidas: 5,
      created_at: isoDaysAgo(1),
    },
  ];

  return {
    profiles: [demoUser, adminUser, ...peerProfiles],
    workouts: DEFAULT_WORKOUTS,
    dailyContents: DEFAULT_DAILY_CONTENTS,
    feedPosts,
    workoutLogs,
    assessments,
  };
}
