# Driftline · Roadmap

Atualizado a 14 de dezembro de 2026. A [visão do jogo](../../GAME_DESIGN.md) reúne as decisões do autor. O [resumo de passagem](../../HANDOFF.md) explica como retomar o projeto.

## Implementado no primeiro setor

- [x] Voo manual, câmara de perseguição, roll, impulso, atracagem em Kestrel e direção pelo cursor sem clicar.
- [x] Voo tático, câmara orbital, seleção de contactos e ordens de aproximação, órbita, distância e paragem.
- [x] Dois mineiros e dois cargueiros ativos num raio de 1 km. Os cinco pilotos usam a mesma física e as mesmas regras económicas.
- [x] Extração de minério pelo jogador e pelos NPCs, refinação, comércio de metal, preços dependentes do stock e saldos finitos.
- [x] Painel F2 com consola, inspetor, desempenho, personalização visual, catálogo da cena, editor local e monitor do mercado.

## Primeira expansão implementada

- [x] Gravação local versionada, três espaços manuais, autosave e recuperação. Menu inicial, pausa e retoma de ordens, atracagem e mineração.
- [x] Colisões sem danos, sensores e equipamento modular em doca.
- [x] Solara, Helios e Vega, quatro sistemas procedurais, assinaturas, mapas, marcadores e portais pagos.
- [x] Travessia animada dos portais com rastos de energia e saída imediata pelo anel de destino.
- [x] Warp livre e por coordenadas, combustível, assistência remota paga e reserva regenerável.
- [x] Mercados locais independentes com preços regionais. Os NPCs mantêm os percursos locais. Transferência de combustível entre naves disponível no domínio.

## Próximos marcos propostos

1. Diferenciar a distribuição de instalações e recursos, produzir e distribuir combustível e avaliar as rotas comerciais entre sistemas. Hoje a reserva local é finita e não é reposta.
2. Experimentar comércio entre sistemas pelos NPCs, simulação distante por eventos e atividades fora da rota. Medir desempenho, afinar os custos de viagem e avaliar a dimensão do módulo principal.
3. Acrescentar cascos, mais equipamento, fações, reputação, riscos de viagem, destruição, recuperação e seguros.
4. Contratar pilotos, permitir receber combustível pela interface da frota, atribuir rotas, construir estações e administrar a tesouraria da corporação.
5. Avaliar aterragens planetárias, rede, servidor autoritativo e persistência partilhada em fases futuras.

A ordem está aberta a discussão. Manter Babylon.js enquanto for adequado e reavaliar o motor com base em requisitos concretos e medições.
