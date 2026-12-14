# SpaceGame

Jogo Web de exploração, pilotagem e comércio espacial. Comunica em português europeu. Escreve código, comentários, logs e texto do jogo em inglês.

1. Ao retomar o projeto, lê o [resumo da sessão](HANDOFF.md). Para alterar código, lê o [índice de arquitetura](.agents/rules/Architecture.md) e só as fichas relevantes. Antes de portar código, consulta a [auditoria](.agents/plans/reuse-audit.md). O RPG World é uma referência de leitura.
2. Verifica as alterações locais e preserva o trabalho em curso. A raiz é a pasta de package.json. Usa TypeScript, Babylon.js e Vite. Mantém package-lock.json sincronizado.
3. O autor testa o jogo. Só executa testes automáticos ou manuais se o autor pedir explicitamente. Quando o preview estiver em uso, atualiza o build com `npm run build` após alterações ao jogo. Em PowerShell podes usar `npm.cmd`. Em documentação, verifica referências e coerência.
4. Regista padrões novos no índice e na ficha correspondente. Atualiza [HANDOFF.md](HANDOFF.md) e o [roadmap](.agents/plans/roadmap.md) ao fechar um marco. Distingue decisões, propostas e implementação. Identifica os testes executados e as limitações.
5. Aguarda que o autor confirme que está tudo bem antes de fazer commit e push. Assim que confirmar, revê as alterações, faz commit apenas do trabalho aprovado e envia-o para o GitHub sem pedir nova confirmação. Verifica se o commit chegou ao repositório remoto.

## Preferências do autor

- Discute decisões grandes de design antes de implementar. Usa a [visão do jogo](GAME_DESIGN.md) para recuperar decisões anteriores. Dá respostas diretas e poupa contexto.
- Organiza o código por responsabilidade. Jogador e NPCs partilham as regras físicas e económicas. A IA escolhe comandos e usa os mesmos sistemas do jogador.
- Para tarefas independentes de maior dimensão, usa subagentes em paralelo quando disponíveis. Delimita os ficheiros de cada agente e centraliza integração, revisão e validação. Resolve tarefas pequenas diretamente. O trabalho não depende do Claude Code.

## Contexto e trabalho em paralelo

- Procura primeiro no índice e usa `rg -n` para localizar símbolos e confirmar assinaturas. Lê apenas o trecho relevante. Pesquisa a documentação com `rg -n "termo" .agents`. Para consultar dependências excluídas pelo `.ignore`, limita `rg --no-ignore` à pasta ou ao ficheiro necessário.
- Edita as fontes. Gera `dist/` pelo build e atualiza o lockfile com npm. Preserva as dependências em `node_modules/`.
- Quando houver sessões em paralelo, consulta `rg -n "^A tocar:" .agents/plans` antes de editar. Em `.agents/plans/<tarefa>.md`, regista o objetivo e uma linha como `A tocar: Codex | src/sky.ts`. Usa caminhos relativos à raiz. Confirma que não há sobreposição após reservar. Se houver, coordena a divisão antes de alterar o ficheiro comum.
- Ao terminar, retira a tua reserva, preserva as das outras sessões e regista os testes e pendências no plano. Atualiza a ficha com o comportamento confirmado. A reserva é uma convenção entre sessões e não bloqueia escritas.
