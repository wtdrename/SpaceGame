# Driftline · SpaceGame

Protótipo local de voo em terceira pessoa com Babylon.js, TypeScript e Vite. Driftline é um nome provisório.

[Retomar o projeto](HANDOFF.md) · [Visão do jogo](GAME_DESIGN.md) · [Roadmap](.agents/plans/roadmap.md) · [Arquitetura](.agents/rules/Architecture.md)

![Vista da nave e da estação Kestrel](flight-preview.jpg)

## Jogar

Usa Node.js com suporte nativo a TypeScript nos testes (ambiente testado em Node 26). Na primeira instalação executa `npm ci`. Para abrir o jogo corre `npm run dev` e segue o endereço local do Vite. Em PowerShell podes usar `npm.cmd`.

| Controlo | Ação |
|---|---|
| Esc | Pausar, retomar, guardar ou carregar uma carreira |
| G | Mapas local e galáctico, preços e cálculo de rota |
| J | Warp para o alvo, cancelar em viagem ou atravessar o portal próximo por 10 CR |
| K | Warp livre segundo a orientação atual da nave. Espaço ou K cancela |
| B | Guardar a posição atual no mapa local, até 12 por sistema |
| H | Combustível, assistência remota e módulos |
| Mover o rato sem clicar | Virar a nave em voo manual com o cursor oculto |
| T / clique esquerdo | Selecionar o contacto indicado junto à mira |
| Ctrl | Manter premido para mostrar o cursor e clicar em Local Contacts, num contacto em voo ou nos botões sem virar a nave |
| Name / Type / Distance | Ordenar todos os contactos do sistema atual por nome, tipo ou distância. Volta a clicar para inverter a ordem. A lista começa pelo mais próximo. |
| Q / E | Rodar para a esquerda ou direita sobre o eixo longitudinal. Largar para manter o ângulo |
| Setas | Virar ou alterar a inclinação vertical |
| W / S ou roda do rato | Regular a velocidade de cruzeiro entre 0 e 75 m/s |
| 0 / 1 | Selecionar cruzeiro nulo ou máximo |
| A / D | Deslizar para a esquerda ou direita sem virar |
| X | Manter premido para recuar até 25 m/s |
| Shift | Manter premido para acelerar até 145 m/s |
| Espaço | Manter premido para travar até parar |
| F | Atracar, cancelar a aproximação ou sair |
| M | Alternar pilotagem manual e ordens táticas |
| Botão direito + arrastar / roda | Rodar a câmara tática / ajustar a distância |
| Espaço no modo tático | Cancelar a ordem e parar |
| F2 | Abrir ou fechar a consola, o inspetor e o monitor |
| R | Repor o voo sem reiniciar o mercado. Com carga ou além de 500 m da origem, a nave mantém a posição |

O HUD mostra a velocidade selecionada em SET. Ao largar Shift ou X, a nave regressa gradualmente a essa velocidade. Espaço trava e coloca SET a zero.

## Primeira rota comercial

Para começares pela mineração, prime M, seleciona **Shale Belt** e escolhe **Approach**. Usa **Mine 1 ore** e fica até 46 m do centro da jazida durante quatro segundos. Depois aproxima-te de Cinder e usa **Sell 1 ore**. Recebes 30 créditos e a refinaria produz um lote de metal. Minério e metal ocupam o mesmo porão de quatro lotes.

1. Prime M, seleciona Cinder e escolhe **Approach**. Quando estiveres a 55 m ou menos, compra um lote de metal no painel da esquerda.
2. Seleciona Kestrel e escolhe **Approach**. A 71 m ou menos podes vender o lote. O saldo e o porão aparecem à esquerda. O stock é partilhado com os cargueiros.
3. Seleciona Mica para experimentar **Orbit** ou **Keep range**. O seletor de distância mede a folga em relação ao raio do alvo. Selecionar outro contacto cancela a ordem anterior.

## Explorar e regressar

Começa em **New game**. Prime G e escolhe **Helios** no gráfico ou na tabela. Seleciona **Target Helios Gate**, prime J e espera que o botão mude para **Jump**. Em voo manual, acelera pelo centro da gate para saltar automaticamente por 10 CR. Basta tocar na superfície de energia com a nave, mesmo com outro alvo selecionado. Também podes premir J junto do portal selecionado para fazer a aproximação automática pelo mesmo preço.

Para regressar, seleciona **Solara Gate** no mapa local. A lista de preços mostra compra e venda de metal por lote e o preço do combustível por unidade.

Seleciona **Unknown signal** e viaja com J. Ao entrar no alcance dos sensores, a jazida fica registada. Extrai minério em dois segundos no modo tático. Usa G para voltar à estação ou a uma posição guardada com B. O warp para um contacto móvel usa a posição no momento da partida.

F atraca na estação local. Em H escolhe um módulo gratuito e reabastece. Fora da doca, **Call fuel tender** compra até 25 unidades, acrescidas de uma taxa de 20 CR. Com o depósito vazio, J e K ativam a reserva regenerável. O voo convencional continua disponível.

## Gravação local

Esc → **Save / Load** dá acesso a três gravações manuais, uma automática e à cópia anterior. **Continue** abre a automática. A gravação usa o armazenamento local do browser, separado por endereço e porta. Mantém o mesmo URL para retomar uma carreira. Em **New game**, guarda primeiro a partida anterior num espaço manual para a conservar. Os sistemas inativos e o universo com o jogo fechado ficam suspensos.

## Ferramentas

F2 permite inspecionar as entidades locais, acompanhar o desempenho e executar comandos como `list`, `inspect atlas`, `target cinder` e `pause`. Fechar com Esc retoma a simulação.

Em **Ship** podes pintar a nave e alterar as asas. **Assets** permite pesquisar modelos da cena e ver os limites da geometria. **System** permite deslocar a refinaria e a jazida e ver o mapa das rotas. **Market** mostra os preços, os saldos e a carga. A pintura e a envergadura acompanham a carreira. As mudanças de posição feitas pelo editor ficam apenas na sessão.

## Validar

Executa `npm test`, `npm run build` e `npm run test:browser`, por esta ordem. O último comando usa Edge e Playwright Core e abre um servidor local temporário para o build. A [ficha de pilotagem](.agents/architecture/02-flight-camera.md) descreve a adaptação do C#.
