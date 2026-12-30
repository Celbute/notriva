# Notificações

Locais, programadas no aparelho; funcionam sem internet e com o app fechado.

1. `planNotifications` calcula as próximas a partir de `buildAgenda` (60 dias à frente; se não preencher o limite do sistema, até 5 anos). Se a antecedência já tinha passado ao salvar, avisa no próprio horário.
2. `diffPlan` compara com o que o sistema tem e só cancela ou cria a diferença. O identificador inclui horário e texto, o que impede duplicatas.
3. Isso roda ao abrir o app, ao voltar para ele e a cada mudança nos dados.

| Tema | Tratamento |
|---|---|
| Limite do sistema | 60 no iOS (máximo 64), 200 no Android. Se não couber tudo, a última vira um aviso para abrir o app |
| Fuso e horário de verão | Horários são "de relógio". O iOS ajusta sozinho; o Android é reprogramado ao abrir o app |
| Precisão no Android | Permissão de alarme exato, pedida em um aviso. Saúde usa `alarmClock` |
| Canal no Android | `lembretes-2`, com o som do NOTRIVA. Se a criação falhar, usa o canal padrão da biblioteca em vez de não avisar |
| Som | `assets/sounds/notriva.wav` (1,9 s), copiado pelo plugin em `app.json`. Para trocar: novo id de canal e aumento de `DELIVERY_VERSION`, porque o Android fixa o som na criação do canal |
| Avisos juntos no Android | Grupo próprio (`threadIdentifier`). Sem ele, o Android agrupa sozinho e um toque no conjunto descarta todos |
| Reinício do aparelho | O `expo-notifications` restaura os agendamentos |
| Privacidade | Por padrão, o nome e a dose não aparecem |
| Ações | Concluir / Já tomei, Adiar 10 min. Abrir a notificação nunca confirma consumo |

**Não há garantia absoluta de entrega**: permissões, modos de concentração, economia de bateria e fabricantes podem atrasar ou impedir avisos. Notificações remotas (push) não foram implementadas.
