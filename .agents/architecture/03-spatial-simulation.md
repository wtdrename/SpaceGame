# 03 • Espaço, sensores e simulação

**Implementado localmente.** `src/world/world.ts` coordena os sistemas e `src/world/system.ts` contém o registo de entidades locais, com distâncias em metros e tempo em segundos. `World.reset()` mantém as referências dos contactos e repõe o estado. `World.player` e `World.traffic` usam a mesma classe `Vessel` em `src/world/vessel.ts`. Os sensores têm alcance 3D de 300 ou 450 m. A lista em `src/overview.ts` permite selecionar qualquer nave do sistema atual e ordenar por nome, tipo ou distância. Sair do alcance dos sensores preserva o alvo e a ordem. Os asteroides decorativos ficam de fora.

- Duas naves mineiras recolhem minério em Shale Belt e vendem-no a Cinder por 30 créditos o lote. Cada lote entregue gera um lote de metal. Dois cargueiros compram metal e entregam-no em Kestrel aos preços da ficha 04. As operações esperam por stock e saldo. A jazida é inesgotável e a procura é limitada pelo saldo da estação.
- O piloto automático de cada NPC escolhe um destino conforme a carga e pede Keep range com 10 ou 20 m de folga. Todos os pilotos usam `Flight.update` e a mesma navegação tática. Mover uma instalação altera o destino sem teletransportar a nave. A mais de 1000 m do jogador a simulação local do NPC fica suspensa. Ao regressar, recupera a velocidade anterior.
- `src/world/render.ts` cria os modelos uma vez e acompanha a posição e velocidade das entidades. Kestrel continua em `src/models.ts`. A cada passo de 1/120 s, `collisions.ts` separa naves, instalações e portais e remove a velocidade de aproximação. A estação admite um corredor para a doca. Não há danos. O warp e as curvas de atracagem ficam isentos.
- `tests/world.test.ts` cobre conservação de créditos, reposição do estado, suspensão e retoma do tráfego e igualdade de trajetória para a mesma ordem.

O estado de cada sistema inativo fica suspenso em memória. Ver [carreiras e viagens](06-careers-travel.md). Os mesmos identificadores locais podem existir em sistemas distintos. O renderer reutiliza modelos pela ordem de estação, refinaria, jazida e quatro naves. Os portais e a assinatura são tratados por `landmarks.ts`.

## Diretrizes para expansão

- Usa posições no mesmo referencial e distâncias 3D para alcance. Em consultas frequentes compara a distância ao quadrado com o raio ao quadrado, com raio não negativo.
- Começa com uma consulta linear que sirva de referência. Quando o custo justificar um índice, mede a distribuição nas três dimensões. O índice original agrupa em XZ e filtra em XYZ. Muitas naves à mesma longitude e profundidade podem aumentar o trabalho mesmo com resultados corretos.
- Separa a deteção de contactos da escolha de destino de um NPC. Mantém contactos e memória por agente ou grupo. Distingue identificadores estáveis das referências temporárias a objetos da cena.
- Se for necessário repartir decisões por vários frames, mede o tempo máximo até cada agente voltar a ser atualizado. O agendamento de decisões não deve controlar o passo de movimento.

## Verificações

Com centro na origem e raio 10, inclui (0, 10, 0) e exclui (0, 11, 0). Compara cada consulta otimizada com a referência linear, incluindo coordenadas negativas, limites de células e contactos removidos. Regista número de candidatos, tempo e alocações com a mesma distribuição de naves.
