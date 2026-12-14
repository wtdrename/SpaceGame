# Arquitetura do SpaceGame

O cliente Web usa Babylon.js, TypeScript e Vite. As fichas 02 a 06 descrevem o protótipo local. A ficha 01 é uma proposta. As decisões para as fases seguintes estão no [plano do jogo](../plans/roadmap.md).

## Onde começar

| Responsabilidade | Ficheiros em `src/` |
|---|---|
| Arranque e ciclo de cada fotograma | `main.ts` integra os módulos e chama `World.update` |
| Entrada, comandos e movimento | `input.ts`, `navigation.ts`, `flight.ts`, `curve.ts` |
| Simulação e transações | `world/world.ts`, `world/system.ts`, `world/vessel.ts`, `world/market.ts`, `world/equipment.ts` |
| Viagens e deteção | `world/galaxy.ts`, `world/warp.ts`, `world/collisions.ts`, `world/sensors.ts`, `landmarks.ts` |
| Travessia dos portais | `world/collisions.ts` deteta a entrada em voo, `bridge.ts` coordena o salto, `gateTransit.ts` anima nave, câmara e rastos e `gateSurface.ts` desenha a energia |
| Carreiras e painéis | `career.ts`, `bridge.ts`, `atlas.ts`, `outfitting.ts` |
| Cena e apresentação | `camera.ts`, `models.ts`, `sky.ts`, `world/render.ts`, `hud.ts`, `overview.ts`, `overview.css`, `style.css` |
| Ferramentas F2 | `dev/tools.ts`, `dev/tools.css`, `dev/designer.ts`, `dev/assets.ts`, `dev/system.ts` |

## Convenções comuns

- Jogador e NPCs obedecem às mesmas regras de voo e economia. A IA escolhe ordens. O movimento passa por `Flight` e as operações económicas por `Market`, com as mesmas validações para qualquer `Vessel`.
- A simulação gere o estado. A interface envia pedidos e apresenta resultados. Evita referências da simulação a HUD, câmaras e painéis.
- Prefere referências explícitas para dependências locais. Reserva eventos globais para notificações entre sistemas. Associa cada subscrição ao respetivo cancelamento.
- Preserva a compatibilidade dos dados serializados. Versiona alterações de formato quando houver persistência.
- Confirma as dependências antes de trazer um módulo. Introduz pacotes, ECS e pooling onde resolvam necessidades demonstradas. Mede antes e depois em condições equivalentes.
- Mantém configurações partilhadas separadas do estado de cada nave, jogador ou estação.

## Índice

| Ficha | Consultar quando a tarefa envolve |
|---|---|
| [01 • Eventos e serviços](../architecture/01-events-services.md) | Comunicação, ciclo de vida, estado estático, reutilização de objetos |
| [02 • Pilotagem e câmara](../architecture/02-flight-camera.md) | Voo manual, ordens táticas, câmara orbital, HUD, atracagem e testes |
| [03 • Espaço e simulação](../architecture/03-spatial-simulation.md) | Entidades, tráfego local, rotas e simulação a 1 km |
| [04 • Carga e economia](../architecture/04-cargo-economy.md) | Porão, créditos, mineração e mercado comum a todos os pilotos |
| [05 • Ferramentas](../architecture/05-devtools.md) | F2, consola, inspetor, desempenho, nave, catálogo, editor do sistema e mercado |
| [06 • Carreiras e viagens](../architecture/06-careers-travel.md) | Formato de gravação, mudança de sistema, portais, mapas e retoma |

Consulta a [auditoria de reutilização](../plans/reuse-audit.md) para localizar os originais e escolher o primeiro teste. Para um novo sistema, acrescenta uma ficha numerada com estado, responsabilidades, localização e verificações.
