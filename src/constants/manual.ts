import type { Href } from 'expo-router';

export type TopicId = 'today' | 'agenda' | 'notes' | 'tasks' | 'reminders' | 'health' | 'shopping' | 'trips' | 'settings';

export interface Topic {
  id: TopicId;
  title: string;
  /** Resumo usado no manual e no passeio guiado. */
  summary: string;
  /** Tela apresentada; no passeio, ela aparece atrás do cartão. */
  href: Href;
  /** Aba da barra inferior, em vez de tela aberta a partir de Mais. */
  tab?: boolean;
  howTo: { title: string; text: string }[];
}

/** Fonte única do manual e do passeio, na ordem do passeio. Mudou uma tela? Atualize aqui. */
export const MANUAL: Topic[] = [
  {
    id: 'today', title: 'Hoje', href: '/', tab: true,
    summary: 'Seu dia em um só lugar: tudo o que tem hora marcada, o que ficou para trás e atalhos para criar algo novo.',
    howTo: [
      { title: 'Criar algo rápido', text: 'Toque em um dos atalhos no alto da tela, como Lembrete ou Tarefa.' },
      { title: 'Concluir um item', text: 'Toque no círculo à direita dele. Toque de novo para desfazer.' },
      { title: 'Ver ou mudar um item', text: 'Toque no nome dele para abrir os detalhes.' },
    ],
  },
  {
    id: 'agenda', title: 'Agenda', href: '/agenda', tab: true,
    summary: 'Compromissos, lembretes, tarefas, doses e viagens no calendário. Veja por mês, semana, dia ou os próximos 30 dias.',
    howTo: [
      { title: 'Marcar um compromisso', text: 'Escolha o dia no calendário e toque em Novo.' },
      { title: 'Entender os pontos coloridos', text: 'Cada cor indica um tipo de item naquele dia. Toque no dia para ver quais são.' },
      { title: 'Repetir um compromisso', text: 'No formulário, escolha a frequência em Repetir a cada.' },
    ],
  },
  {
    id: 'notes', title: 'Anotações', href: '/notes', tab: true,
    summary: 'Escreva ideias e informações sem se preocupar em salvar: o app salva sozinho enquanto você digita.',
    howTo: [
      { title: 'Encontrar uma anotação', text: 'Use Pesquisar. Vale parte do título, do texto, da etiqueta ou da categoria, com ou sem acento.' },
      { title: 'Transformar em tarefa', text: 'Abra a anotação e toque em Transformar em tarefa. A anotação continua guardada.' },
      { title: 'Recuperar o que foi apagado', text: 'Toque no filtro Lixeira e depois em Recuperar.' },
    ],
  },
  {
    id: 'tasks', title: 'Tarefas', href: '/tasks', tab: true,
    summary: 'O que você precisa fazer, com ou sem prazo. Divida em etapas e use os filtros para achar o que importa agora.',
    howTo: [
      { title: 'Criar uma tarefa', text: 'Toque em Nova e dê um título. Prazo, prioridade e categoria são opcionais.' },
      { title: 'Receber um aviso', text: 'Preencha a data e o horário da tarefa. Sem horário, ela aparece no dia, mas não avisa.' },
      { title: 'Ver as atrasadas', text: 'Toque no filtro Atrasadas. Elas também aparecem em Hoje, em Ficou para trás.' },
    ],
  },
  {
    id: 'reminders', title: 'Lembretes', href: '/reminders',
    summary: 'Avisos na hora que você escolher, uma vez ou repetidos, mesmo sem internet. Ficam em Mais.',
    howTo: [
      { title: 'Criar um lembrete', text: 'Toque em Novo lembrete, escreva o que quer lembrar e escolha a data e o horário.' },
      { title: 'Ser avisado antes', text: 'Em Avisar, escolha a antecedência, de 5 minutos a 1 dia.' },
      { title: 'Adiar um aviso', text: 'Na notificação, toque em Adiar 10 min. O item continua pendente até você concluir.' },
    ],
  },
  {
    id: 'health', title: 'Saúde', href: '/health',
    summary: 'Horários de medicamentos e suplementos, com registro do que você tomou. Só você confirma: ver o aviso não conta como tomado.',
    howTo: [
      { title: 'Cadastrar', text: 'Toque em Medicamento ou Suplemento e informe o nome, a quantidade e os horários da sua prescrição.' },
      { title: 'Registrar uma dose', text: 'Toque em Já tomei ou Não tomei. Errou? Toque em Desfazer.' },
      { title: 'Pausar sem apagar', text: 'Abra o item e ligue Suspender. O histórico é mantido.' },
      { title: 'Privacidade', text: 'O nome e a dose ficam ocultos nas notificações. Dá para mudar em Configurações.' },
    ],
  },
  {
    id: 'shopping', title: 'Compras', href: '/shopping',
    summary: 'Listas para levar ao mercado: adicione itens com quantidade e marque o que já pegou.',
    howTo: [
      { title: 'Montar a lista', text: 'Toque em Nova lista, dê um nome e adicione os itens. A quantidade é opcional.' },
      { title: 'Marcar o que comprou', text: 'Toque no item. Ele passa para Comprados.' },
      { title: 'Usar a mesma lista de novo', text: 'Toque em Desmarcar tudo antes da próxima compra.' },
    ],
  },
  {
    id: 'trips', title: 'Viagens', href: '/trips',
    summary: 'Datas, hospedagem e a lista do que levar, com o que já foi separado e o que já está na mala.',
    howTo: [
      { title: 'Montar a mala', text: 'Abra a viagem e adicione itens, ou toque em Adicionar itens básicos para começar.' },
      { title: 'Acompanhar', text: 'O círculo marca o item como separado. O ícone de mala marca que ele já foi guardado.' },
      { title: 'Reaproveitar', text: 'Toque em Duplicar viagem e lista. A cópia vem com tudo desmarcado.' },
    ],
  },
  {
    id: 'settings', title: 'Configurações', href: '/settings',
    summary: 'Deixe o app do seu jeito: seu nome, tema claro ou escuro, a cor de cada tema, categorias e quais avisos receber.',
    howTo: [
      { title: 'Mudar a cor do app', text: 'Em Aparência, escolha uma cor pronta ou deslize para achar o seu tom.' },
      { title: 'Desligar um tipo de aviso', text: 'Em Notificações, desligue o tipo que não quer receber.' },
      { title: 'Criar categorias', text: 'Em Organização, toque em Categorias. Elas valem para anotações, tarefas e lembretes.' },
    ],
  },
];

export const QUESTIONS: { title: string; text: string }[] = [
  { title: 'O aviso chegou, mas sem som', text: 'Confira se o celular está no silencioso ou em Não perturbe e se o volume das notificações está alto o bastante.' },
  { title: 'O aviso não chegou ou atrasou', text: 'Veja em Configurações se há algum alerta sobre permissão. A economia de bateria do celular também pode atrasar avisos.' },
  { title: 'Onde ficam meus dados?', text: 'Neste aparelho. O app funciona sem internet. Se você desinstalar o NOTRIVA, os dados dele são apagados.' },
];
