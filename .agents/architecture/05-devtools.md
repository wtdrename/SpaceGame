# 05 • Ferramentas de desenvolvimento

O painel de `src/dev/tools.ts` usa `src/dev/tools.css`. F2 abre ou fecha a janela modal. Esc fecha. A simulação fica ativa até selecionar Pause. Fechar retoma a simulação. Durante a utilização do painel, o cliente deve suspender a leitura dos controlos da nave e manter a renderização.

- `createTools` recebe a cena, um fornecedor de entidades e as ações de seleção, reposição e pausa. `open` indica se o painel está aberto. `toggle()` alterna a visibilidade. `update()` após a renderização atualiza os dados até quatro vezes por segundo. A instrumentação é libertada quando a janela fecha.
- O monitor apresenta FPS, intervalo entre fotogramas, chamadas de desenho e malhas ativas. O heap JavaScript aparece quando o navegador expõe o valor. Esta leitura não mede a memória da GPU.
- O inspetor mostra a atividade, posição, velocidade, carga e créditos fornecidos pela entidade. O botão Target envia o identificador ao cliente. A nave do jogador usa o identificador `player` e está excluída dos alvos.
- A consola aceita `help`, `list`, `inspect <id>`, `target <id>`, `pause`, `resume`, `reset` e `clear`. Aceita nomes completos em vez de identificadores. Mantém até 50 mensagens na sessão e não executa JavaScript introduzido pelo utilizador.

## Separadores de edição e consulta

- Ship em `src/dev/designer.ts` clona os materiais partilhados para alterar apenas Swift. Quatro predefinições, três canais de cor e envergadura entre 80% e 125%. Mudanças cosméticas.
- Assets em `src/dev/assets.ts` agrupa as malhas por raiz. A pesquisa aceita nomes de peça ou material. As contagens de geometria incluem instâncias e malhas ocultas. Bounds mostra caixas envolventes. Fechar ou mudar de separador limpa o realce.
- System em `src/dev/system.ts` edita Cinder e Shale Belt nos três eixos, até 500 m da origem por eixo. `World.moveSite` exige 30 m livres entre as superfícies. Kestrel fica fixa. As rotas acompanham as posições. Reset layout restaura o mapa sem alterar a economia.
- Market em `src/dev/tools.ts` mostra preços, carga e saldos das entidades económicas.

A carreira inclui os três canais de cor e a envergadura. O editor de posições afeta apenas a sessão do sistema atual. Os nomes de Solara servem de exemplo nos restantes sistemas. O teste integrado está em `tests/browser.mjs`.
