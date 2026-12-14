# Auditoria de reutilização do RPG World

13 de dezembro de 2026 · [RPG_WORLD_V3, revisão d32a22f](https://github.com/wtdrename/RPG_WORLD_V3/tree/d32a22fa2991909fe37c772d2239e4df41daf735/Assets/Scripts)

## Atualização Web de 14 de dezembro de 2026

A decisão de usar Web substitui a proposta Unity abaixo. O inventário original descreve dependências C# e serve de referência histórica. Cada port requer validação em TypeScript.

| Origem na revisão d32a22f | Destino | Validação |
|---|---|---|
| Utils/CubicBezier.cs, Evaluate | src/curve.ts, evaluate | Pesos de Bernstein, pontos extremos e cópia dos controlos |
| Vehicles/FlyingVehicleController.cs, tabela de arco e DistanceToT | src/curve.ts, atDistance | 32 segmentos, pesquisa binária, trajetória não uniforme e caso degenerado |

A ficha [Pilotagem](../architecture/02-flight-camera.md) descreve a integração. Foram testados os resultados em TypeScript sem execução comparativa em Unity. Próximos candidatos são afinidades dirigidas e transações de créditos com limites seguros. Manter as dependências Unity fora do cliente Web.

## Proposta histórica para Unity

Começar com um protótipo Unity local de pilotagem e aproximação a uma estação. O primeiro candidato à extração é `CubicBezier` para a trajetória de atracagem. Introduzir as restantes peças à medida que a cena precisar delas. Adiar a criação de um pacote comum até os dois projetos precisarem da mesma API.

## Âmbito e evidência

Análise estática dirigida de 24 dos 509 ficheiros C# em `Assets/Scripts/`. Os caminhos da tabela são relativos a essa pasta. Foram examinados símbolos, dependências e trechos de implementação, com revisão adicional das regras de arquitetura, versão do Editor e pacotes. A lista cobre a amostra, sem validação de cenas, prefabs, compilação ou execução. O código original permanece no RPG World.

- `ProjectSettings/ProjectVersion.txt` indica Unity 6000.3.11f1.
- `Packages/manifest.json` declara URP 17.3.0, Input System 1.19.0 e CrashKonijn GOAP 3.1.2. O ficheiro de resolução inclui Mathematics 1.3.3, Burst 1.8.28 e Entities 1.4.2.
- São versões do RPG. Conferir os pacotes efetivamente instalados no SpaceGame. Evitar copiar o manifesto completo. Verificar separadamente disponibilidade e licença de dependências externas como ProjectDawn antes de qualquer migração.

## Inventário

**Reutilizar** indica um núcleo isolável. **Adaptar** exige alterações ao contrato ou às dependências. **Referência** aproveita a abordagem. **Adiar** indica baixo valor para a primeira cena.

| Origem | Decisão | Evidência e ação |
|---|---|---|
| `Utils/CubicBezier.cs` | Reutilizar | Estrutura com quatro pontos Vector3 e Evaluate. Verificar os extremos t=0 e t=1 e uma trajetória inclinada. |
| `BLACKBOARD/EventBus.cs` | Reutilizar | Extrair o núcleo genérico com o registo de limpeza. Separar os eventos concretos de câmara e pausa. |
| `Managers/ServiceLocator.cs` | Reutilizar | Registo por tipo com reset de sessão. Só introduzir quando houver serviços globais. Testar registo duplicado e remoção. |
| `Utils/SpatialMath.cs` | Adaptar | Selecionar distâncias e alcance 3D. As sobrecargas float3 exigem Mathematics. Isolar auxiliares 2D. |
| `Vehicles/FlyingVehicleController.cs` | Adaptar | Aproveitar estados de aproximação e partida e amostragem de arco. Substituir groundPoint e o perfil terrestre pela pose da doca. |
| `Managers/ObjectPoolManager.cs` | Adaptar | Depende de Data/PooledItem.cs e ServiceLocator. Preservar pré-aquecimento e medir o limite de criações por frame. Rever a ordem de ativação. |
| `Audio/AudioManager.cs` | Adaptar | Usa SoundDataSO, misturador e ManualCameraController. Isolar a referência ao ouvinte e confirmar dependências de assets. |
| `Economy/Credits.cs` | Adaptar | Usa SerializeField e Mathf. Rever limites, precisão e atomicidade antes de reutilizar. Ver caso abaixo. |
| `Inventory/Inventory.cs` | Adaptar | Há operações de grelha, pilhas e peso. Separar ItemData e decidir se o porão precisa de grelha. |
| `Inventory/InventoryOps.cs` | Adaptar | Extrair transferências independentes de CharacterEntity, EquipmentSlot e EquipmentManager. Validar o destino antes de remover a carga. |
| `Characters/faction/FactionManager.cs` | Adaptar | Conservar a relação dirigida. Separar CharacterStats, perfis de ofensas e identidade de instância. |
| `Managers/CharacterSpatialIndex.cs` | Referência | Grelha XZ, filtro final 3D, resultados CharacterCombat. Usa ProjectDawn, Jobs e Entities. Comparar com uma consulta linear antes de adotar. |
| `Managers/GlobalPerceptionSystem.cs` | Referência | Fila de mudanças e atitudes por contacto. Redefinir contactos em função dos sensores da nave. |
| `Managers/GlobalTargetingSystem.cs` | Referência | Reavaliação ligada a CharacterCombat, EngagementManager e CharacterBlackboard. Separar seleção de contactos e respetiva validade. |
| `BLACKBOARD/CharacterBlackboard.cs` | Referência | Memória de personagem com efeitos físicos e RabbitBlackboard. Extrair apenas o conceito de memória por agente. |
| `BLACKBOARD/SquadBlackboard.cs` | Referência | Partilha de contactos e pontos de patrulha. Avaliar para grupos de mercadores. |
| `UtilityAI/UtilityBrainSO.cs` | Referência | Pontuação com estado de personagens. Redefinir critérios para destinos comerciais. |
| `GOAP/LifeSimulator.cs` | Adiar | Necessidades de NPCs, Entities, ProjectDawn e CrashKonijn. Um percurso entre duas estações basta para testar o primeiro mercador. |
| `GOAP/ThrottledGoapController.cs` | Referência | Escalonamento e tentativas com níveis de detalhe. Medir a latência das decisões antes de portar. |
| `Managers/WorldSimulationManager.cs` | Referência | Regista LifeSimulator para processar necessidades. Generalizar apenas quando for preciso simular agentes distantes. |
| `Player/PlayerInputManager.cs` | Referência | Centraliza input, mas conhece seleção de unidades e menus do RPG. Definir ações de voo e interface próprias. |
| `Camera/ManualCameraController.cs` | Referência | Aproveitar suavização e seguimento. Remover pressupostos de altura do terreno e deslocamento nas margens do ecrã. |
| `Editor/StressTestWindow.cs` | Referência | Preservar medições por níveis de carga. Substituir NavMesh e ragdolls por naves e trajetórias reproduzíveis. |
| `Editor/SceneValidatorWindow.cs` | Adiar | Valida colisores e materiais. Rever quando existirem prefabs de naves e estações. |

## Risco concreto na economia

Em `Credits.TransferTo`, o débito ocorre antes de `other.TryAdd`. O crédito limita o valor e devolve sucesso, mesmo que o saldo pretendido exceda a capacidade. A expressão com `Mathf.Min` e uma soma em `long` também pode passar por precisão de vírgula flutuante. Além disso, um ouvinte de `Changed` pode observar o débito antes do crédito.

Teste proposto para a adaptação com saldo inteiro de 32 bits. Iniciar A com 10 e B com 2 147 483 646. Transferir 2 deve falhar, preservar ambos os saldos e emitir zero notificações. Transferir 1 deve resultar em A = 9 e B = 2 147 483 647. Validar a capacidade por subtração antes de somar, aplicar os dois valores e só então publicar as alterações. Este cenário resulta da leitura do código e ainda não foi executado.

## Sequência de validação

1. Confirmar a raiz Unity e compilar o projeto base. Registar erros preexistentes.
2. Criar uma cena de teste com uma nave e uma doca inclinada. Validar [pilotagem e curva de aproximação](../architecture/02-flight-camera.md).
3. Quando houver consumidores independentes, validar [eventos e ciclo de vida](../architecture/01-events-services.md) em duas sessões consecutivas.
4. Adicionar [um contacto e sensores](../architecture/03-spatial-simulation.md) e comparar o resultado com a referência linear.
5. Validar [uma compra e uma recusa](../architecture/04-cargo-economy.md) antes de ligar o mercado à interface.

Registar, por módulo migrado, a revisão de origem, o destino no SpaceGame, dependências introduzidas e resultados dos testes. Nenhum módulo foi migrado nesta auditoria.
