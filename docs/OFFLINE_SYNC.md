# Offline e sincronização

**Hoje:** tudo funciona offline. Ainda **não há sincronização**: os dados ficam só no aparelho e desinstalar o app os apaga.

**Já preparado para a Fase 2:** UUIDs gerados no aparelho, exclusão lógica, `version` e `dirty` por linha, `synced_at` no servidor como cursor e RLS.

**Plano:** enviar linhas `dirty` (pais antes de filhos) condicionadas à versão conhecida; baixar as com `synced_at` maior que o cursor; quando os dois lados mudaram, unir campos diferentes e, se o mesmo campo mudou, guardar as duas versões e deixar a pessoa escolher.
