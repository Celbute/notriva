# Situação e próximos passos

## Fase 1 — implementada

| Área | Requisitos |
|---|---|
| Dashboard | RF001 a RF004 (hábitos entram na Fase 2) |
| Anotações | RF005 a RF008 (busca com filtro por categoria; período e relevância, na Fase 2) |
| Lembretes | RF012, RF013, RF014 (ativar por tipo, adiar 10 min) |
| Saúde | RF018 a RF021; histórico simples do RF022 |
| Agenda | RF025 a RF029, exceto editar o conteúdo de uma única ocorrência (concluir ou cancelar uma ocorrência já funciona) |
| Viagens | RF031 a RF033; duplicar viagem; lembretes associados |
| Ajuda | Pedido à parte: manual em Mais, convite no primeiro acesso e passeio guiado opcional pelas telas (`src/constants/manual.ts`) |
| Compras | Pedido à parte: listas, itens com quantidade, marcar comprado, desmarcar tudo para reutilizar, atalho e resumo na tela Hoje |
| Tarefas | RF038 a RF040 |
| Ajustes | Nome, tema, cor do app em cada tema, categorias, conta (RF056, RF057 e RF060 em parte) |

Validado em emulador Android e, em parte, em um Galaxy A22 (veja `TESTING.md`). Pendente para encerrar a fase: iPhone, restante do roteiro em Android real, e o fluxo de conta em um projeto Supabase real.

## Fase 2
Sincronização e conflitos, hábitos, tarefas recorrentes (RF041), estoque, modelos de listas, checklist inteligente, relatórios, central de notificações (RF015), pesquisa avançada, exportação de dados.

## Fase 3
Voz, OCR, anexos, linguagem natural, assistente, localização, biometria.

## Fase 4
Widgets, Google Calendar e calendários nativos, atalhos, push, outros idiomas (hoje os textos estão nas telas; extrair antes de traduzir).
