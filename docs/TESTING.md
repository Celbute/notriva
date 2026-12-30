# Testes

`npm test` cobre: datas e recorrência, plano de notificações, repositórios (SQLite real), troca de contas no aparelho e a migração do Supabase com RLS (Postgres em memória).

## Roteiro manual em aparelho

Feito em 30/12/2026 no emulador Android 15 (API 35), com o Expo Go 58.0.7:

- [x] Entrega com o app aberto, em segundo plano, com o processo encerrado e após reiniciar o aparelho.
- [x] Editar o horário: só o novo aviso fica programado.
- [x] Concluir antes da hora: o alarme é cancelado.
- [x] Já tomei e Adiar, com `opensAppToForeground: false` só durante o teste (veja a limitação abaixo). O adiado não conta como tomado.
- [x] Permissão negada: o aviso aparece e leva aos ajustes.
- [x] Alarme exato: sem a permissão, o aviso atrasou cerca de 1 minuto; com ela, chegou na hora.

Feito em 30/12/2026 no mesmo emulador, com uma build de release própria (arm64, chave de depuração):

- [x] Canal "Lembretes" criado com prioridade alta, som e vibração.
- [x] Com o app encerrado: Já tomei, Concluir e Adiar agem só no item do aviso; tocar em um aviso abre o item.
- [x] Dois avisos juntos: tocar no conjunto recolhido não descarta nenhum. A seta abre o conjunto.
- [x] Barra de abas flutuante: última linha visível no fim da rolagem e barra oculta com o teclado aberto.
- [x] Logo na tela de abertura e no ícone das notificações.

Feito em 30/12/2026 em um Galaxy A22 (Android 13), com a mesma build:

- [x] App encerrado, tela apagada e economia de bateria ligada: três avisos para 15:38 chegaram em até 2 segundos, com o nome do medicamento oculto.
- [x] Os três itens avisados foram respondidos e gravados como tomado ou concluído.
- [x] Atualização por cima da versão anterior: dados mantidos, canal `lembretes-2` criado com `raw/notriva` e canal antigo removido.
- [x] Aviso das 16:09 entregue às 16:09:00 pelo canal `lembretes-2`.
- [x] Lista de compras: criar, adicionar com quantidade, marcar, desmarcar tudo e excluir.

Lógica de datas (`tests/schedule.test.ts`): término antes do início, série que nunca acontece, horários que já passaram, antecedência vencida, remarcação, avisos a mais de 60 dias e doses após troca de horário. As mensagens e o bloqueio do calendário foram conferidos no navegador.

Versão 1.0.1 instalada por cima da 1.0.0 no emulador Android 15, com preferências mantidas; lembrete com antecedência vencida avisou no próprio horário.

APK assinado com a chave definitiva, instalado do zero no emulador Android 15: abre, mostra o convite, faz o passeio (o botão voltar recua um passo) e aceita reinstalação por cima. A parte de 32 bits não foi testada em aparelho.

Manual e passeio testados no navegador: convite, nove passos na ida e na volta, sair no meio, concluir, reabrir pelo Manual e escolha lembrada.

Lista de compras testada no navegador: criar, adicionar, editar, marcar, desmarcar tudo, remover comprados e excluir.

Falta fazer:

- [ ] Som do NOTRIVA ouvido em aparelho (o A22 estava no silencioso).
- [ ] Android real parado por horas (modo de repouso profundo).
- [ ] Todo o roteiro em iPhone.
- [ ] Sem internet.
- [ ] Trocar o fuso e reabrir: o horário de relógio se mantém.
- [ ] Conta: criar, confirmar, sair, recuperar senha e excluir.
- [ ] Leitor de tela (TalkBack e VoiceOver) e fonte grande.

### Limitações do Expo Go 58.0.7 no Android

- `setNotificationChannelAsync` falha com qualquer canal. O app usa então o canal padrão da biblioteca.
- Abrir o app a partir de uma notificação derruba o próprio Expo Go (`LauncherActivity` acessa o banco na thread principal). A ação não se perde: foi aplicada ao reabrir.
