# Driftline · Visão do jogo

O jogador começa como piloto independente num setor onde outras naves extraem, transportam e vendem recursos. Pode ganhar a vida a pilotar uma nave ou, a prazo, gerir uma corporação. A escolha de profissão é livre. O jogo deve permitir mudar de atividade sem recomeçar a carreira.

## Decisões de design

| Pilar | Experiência pretendida |
|---|---|
| Pilotagem direta | Ação inspirada em Starlancer. Direção contínua pelo cursor, roll independente, aceleração, impulso temporário e deslocamento lateral. |
| Comando tático | Ordens por alvo inspiradas em EVE Online. Selecionar contactos, aproximar, orbitar e manter distância. Alternar de modo na mesma nave durante a viagem. |
| Economia | Mineradores, transportadores, instalações e jogador disputam recursos reais. Preços, oferta e procura devem criar oportunidades de comércio e produção. |
| Liberdade | A progressão aberta de Kenshi é uma referência. O jogador escolhe a sua atividade, os seus aliados e o grau de risco. |
| Exploração | Combinar zonas compactas e rotas rápidas com grandes distâncias e descobertas fora das rotas, com referências em Elite Dangerous e EVE Online. |
| Personalização | Escolher casco, módulos e equipamento conforme o uso da nave. Separar o desempenho das opções cosméticas. |
| Progressão e risco | A longo prazo, contratar pilotos, operar frotas e gerir estações e corporações. A destruição implica perder a nave e a carga. Os seguros devem mitigar parte do prejuízo. |
| Direção artística | Low poly com silhuetas fáceis de reconhecer, faces planas, painéis claros, estruturas escuras, laranja e luzes ciano. Privilegiar iteração rápida no browser. |

## Regra central do mundo

**A identidade do piloto não confere privilégios físicos ou económicos.** Para a mesma nave, estado inicial e ordem, o movimento deve ser equivalente. O mesmo negócio exige a mesma distância, capacidade, disponibilidade, preço e saldo. Os meios iniciais, o equipamento e as decisões podem variar.

Por exemplo, quando um mineiro vende um lote em Cinder, o comprador paga com créditos próprios. O lote de metal produzido fica disponível para todos. Se um cargueiro o comprar primeiro, o jogador tem de esperar por nova oferta ou procurar outra atividade.

## Universo e viagens

Decisões do autor, 14 de dezembro de 2026. A galáxia combina sistemas centrais fixos e regiões procedurais. Cada sistema contém espaço 3D contínuo. O warp livre e o warp por destino gastam combustível. Os portais ligam sistemas solares e cobram créditos. As economias regionais criam rotas de comércio. A exploração de superfícies planetárias fica para uma fase futura.

Uma nave sem combustível pode pedir assistência paga, receber combustível de outra nave da frota ou ativar propulsão de emergência lenta com energia regenerável. A gestão de frotas continua por implementar. As taxas, distâncias e preços atuais são parâmetros experimentais.

## Âmbito atual

O protótipo é local e individual, com NPCs ativos perto do jogador. A primeira atividade completa é a cadeia Shale Belt → Cinder → Kestrel. As profissões dos NPCs são fixas. Há três módulos funcionais alternativos para Swift e personalização cosmética. O primeiro mapa inclui três sistemas fixos e quatro procedurais, com mercados independentes e simulação local. O planeta pertence ao cenário.

Multiplayer fica para uma fase posterior. A cobertura dos seguros, os custos de recuperação, a escala das viagens e o funcionamento da economia distante continuam em aberto. O [roadmap](.agents/plans/roadmap.md) distingue a implementação atual das propostas. As regras técnicas ficam no [índice de arquitetura](.agents/rules/Architecture.md).
