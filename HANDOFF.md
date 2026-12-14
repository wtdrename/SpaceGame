# Retomar o SpaceGame

Atualizado a 14 de dezembro de 2026. **Driftline** é o nome provisório. O projeto é um jogo Web para PC em TypeScript, Babylon.js e Vite. A raiz é a pasta de `package.json`. Não requer Unity, Blender ou Claude Code.

## Ponto de partida

1. Segue o [AGENTS.md](AGENTS.md). O [índice técnico](.agents/rules/Architecture.md) indica onde vive cada sistema. Lê apenas as fichas ligadas à tarefa.
2. A primeira expansão introduziu carreiras locais, viagens, mercados regionais, colisões, sensores e módulos. Consulta a [ficha 06](.agents/architecture/06-careers-travel.md) para a persistência e o [README](README.md) para os controlos.
3. Antes do próximo marco discute prioridades com o autor. Ver [roadmap](.agents/plans/roadmap.md) e [decisões de design](GAME_DESIGN.md). Mantém TypeScript e Babylon.js.

## Jogar

Seleciona New game ou Continue. M alterna os modos de voo, F atraca, F2 abre o editor, G mostra rotas e preços, H abre serviços e Esc pausa. Em G seleciona Helios e o portal indicado. J viaja até ao portal e J junto dele paga 10 créditos para saltar. K inicia warp livre. B marca a posição. Em modo tático procura Unknown signal para descobrir uma jazida rica. A rota de Solara continua a ser Shale Belt → Cinder → Kestrel.

Em manual, T ou clique esquerdo seleciona o contacto na mira. Mantém Ctrl premido para mostrar o cursor e selecionar na lista Local Contacts ou diretamente em voo. Shift ativa o boost. Voar pela abertura de qualquer portal ativa o salto por 10 CR, mesmo sem o selecionar. A nave sai pelo portal de regresso, virada para o interior do sistema. A sequência completa com J dura 2,5 s. Na entrada em voo passa diretamente à saída. O salto e a gravação ocorrem ao tocar na superfície.

Os sete sistemas têm mercados independentes. Apenas o tráfego do sistema atual até 1 km do jogador avança. A entrega de combustível é uma operação remota. Não há frotas, reposição industrial de combustível, rede ou aterragens em planetas. Asteroides de cenário sem colisão. A transferência entre naves está testada no domínio e ainda não está no HUD.

## Arranque e validação

Na primeira instalação usa `npm.cmd ci`. Para desenvolver usa `npm.cmd run dev`. O preview em [127.0.0.1:4173](http://127.0.0.1:4173/) serve o build. Para o recriar usa `npm.cmd run build` e `npm.cmd exec -- vite preview --host 127.0.0.1 --port 4173`. Mantém a origem do browser para aceder às gravações. Esta pasta não tinha Git inicializado. Volta a verificar reservas antes de editar.

Os 36 testes e o percurso no Edge passaram antes da alteração dos contactos e do cursor em manual. O autor testa os novos controlos. O desempenho em hardware real continua por medir.
