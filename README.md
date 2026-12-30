<p align="center">
  <img src="assets/images/icon.png" width="112" alt="Ícone do NOTRIVA">
</p>

# NOTRIVA

**Organize. Lembre. Realize.**

Aplicativo de organização pessoal em português para Android e iOS. Reúne em um só lugar o que você precisa fazer, lembrar e levar. Funciona sem conta e sem internet: os dados ficam no aparelho.

<p align="center">
  <img src="docs/images/hoje.png" width="19%" alt="Tela Hoje, com atalhos e os itens do dia">
  <img src="docs/images/agenda.png" width="19%" alt="Agenda mensal com os compromissos do dia">
  <img src="docs/images/saude.png" width="19%" alt="Tela Saúde, com botões Já tomei e Não tomei">
  <img src="docs/images/compras.png" width="19%" alt="Lista de compras com itens marcados">
  <img src="docs/images/convite.png" width="19%" alt="Convite para o passeio guiado">
</p>

## O que ele faz

- **Hoje:** tudo do dia em ordem de horário, com atalhos para criar.
- **Lembretes:** com repetição, antecedência e som próprio.
- **Agenda:** compromissos por mês, semana, dia ou próximos.
- **Saúde:** horários de medicamentos e suplementos e registro do que foi tomado.
- **Tarefas:** prazo, prioridade, etapas e etiquetas.
- **Anotações:** busca, favoritas, arquivo e lixeira.
- **Compras:** listas com quantidade, que podem ser reutilizadas.
- **Viagens:** lista do que separar e do que já está na mala.
- **Ajuda e aparência:** manual, passeio guiado, tema claro ou escuro e cor à escolha.

> O NOTRIVA ajuda a organizar horários. Ele não recomenda doses nem substitui a orientação de um profissional de saúde.

**Situação:** versão 1.0.1, testada em Android. Ainda não foi testada em iPhone. Veja o [planejamento](docs/ROADMAP.md) e os [testes](docs/TESTING.md).

## Rodar o projeto

Precisa de Node 22 ou mais novo.

```bash
npm install
npm start
```

Feito com React Native, Expo, TypeScript e SQLite. Para testar avisos, use um aparelho ou emulador; a versão web serve só para desenvolver a interface.

### Contas (opcional)

1. Crie um projeto no Supabase e copie `.env.example` para `.env.local`, com a URL e a chave **pública**.
2. Aplique o banco: `npx supabase link` e `npx supabase db push`.
3. Configure os e-mails com código: veja [docs/API.md](docs/API.md).

## Salvar mudanças no Git

Repita estes passos a cada mudança, na pasta do projeto.

**1. Confira se está tudo funcionando**

```bash
npm run typecheck && npm run lint && npm test
```

**2. Veja o que mudou**

```bash
git status
```

**3. Escolha o que vai entrar** (o ponto inclui tudo)

```bash
git add .
```

**4. Faça o commit**, dizendo o que mudou

```bash
git commit -m "Corrige o horário dos lembretes"
```

**5. Envie para o GitHub**

```bash
git push
```

### Só na primeira vez

Crie um repositório vazio no GitHub e conecte o projeto, trocando `USUARIO` pelo seu:

```bash
git remote add origin https://github.com/USUARIO/notriva.git
git push -u origin main
```

### Se algo der errado

| Situação | O que fazer |
|---|---|
| Incluiu um arquivo sem querer, antes do commit | `git restore --staged nome-do-arquivo` |
| Errou a mensagem do último commit, ainda não enviado | `git commit --amend -m "Mensagem certa"` |
| O `git push` foi recusado porque o GitHub tem algo novo | `git pull --rebase` e depois `git push` |

Nunca envie senhas, arquivos `.env` ou a assinatura do app. O `.gitignore` já bloqueia os nomes conhecidos, mas confira o `git status` antes do commit.

## Documentação

| Documento | Conteúdo |
|---|---|
| [ARCHITECTURE](docs/ARCHITECTURE.md) | Como o código está organizado |
| [NOTIFICATIONS](docs/NOTIFICATIONS.md) | Como os avisos funcionam |
| [DISTRIBUTION](docs/DISTRIBUTION.md) | Como gerar o APK |
| [ROADMAP](docs/ROADMAP.md) | O que está pronto e o que vem depois |
| [TESTING](docs/TESTING.md) | O que foi testado e o que falta |
