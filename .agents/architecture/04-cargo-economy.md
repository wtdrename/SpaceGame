# 04 • Carga, créditos e reputação

**Implementado no protótipo local.** Cada nave começa com quatro espaços, partilhados entre minério e metal. O jogador começa com 250 créditos e os NPCs com 500. `src/world/market.ts` concentra stock, preços e operações. Em Solara, Cinder vende a max(38, 60 − 2 × stock). Kestrel compra a max(66, 86 − lotes entregues). São preços experimentais.

`Market.quote` verifica saldo, carga e distância (raio da instalação + 25 m). `Market.trade` revalida o preço antes de transferir um lote. `Market.extract` exige quatro segundos seguidos ao alcance de Shale Belt ou dois numa jazida rica descoberta. A venda de um lote de minério à refinaria rende 30 créditos e cria um lote de metal. A IA tenta novamente após dois segundos se uma operação local for recusada. O painel tático em `src/hud.ts` apresenta o preço e explica recusas. O reset da nave preserva as trocas. A carreira guarda saldos e stock por sistema. `tests/world.test.ts` cobre preços desatualizados, compras remotas, saldo total, carga e tempo de mineração de todos os pilotos.

O módulo escolhido em doca altera a capacidade para seis lotes, a aceleração em 20% ou os sensores em 50%. Impede a remoção se a carga exceder a nova capacidade. Os preços dependem da região e do stock. A estação vende combustível da reserva local, inicialmente 1000 unidades. A entrega remota acrescenta 20 CR a um máximo de 25 unidades compradas. `Market.transferFuel` valida distância e capacidade para duas naves. Falta a gestão de frotas para expor a transferência na interface.

## Propostas de expansão

- Separa a definição de uma mercadoria da quantidade em cada porão. O domínio valida e altera o inventário. A interface pede operações e apresenta o resultado.
- Representa os créditos por unidades inteiras. Valida quantidade, preço total, saldo, capacidade do destinatário e espaço para carga antes de alterar o estado. Verifica overflow também na multiplicação do preço pela quantidade.
- Numa compra concluída, os dois saldos e os dois inventários devem estar coerentes antes de notificar observadores. Uma recusa preserva todos os valores. A soma dos créditos e a quantidade total do produto conservam-se numa troca sem taxas.
- A reputação tem direção. Usa a ordem observador, sujeito. Evita guardar identificadores de instância Unity como identidade persistente.

## Verificações

Testa saldo insuficiente, porão cheio, preço inválido, quantidade nula, transferência para a própria carteira e destinatário a uma unidade do limite a receber duas. Na compra válida, confirma que um ouvinte do primeiro evento já vê a troca completa. Testa que alterar a opinião de A sobre B não altera automaticamente a de B sobre A.
