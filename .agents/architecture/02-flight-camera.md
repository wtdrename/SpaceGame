# 02 • Pilotagem e câmara

**Implementado no protótipo Web.** `src/main.ts` integra os módulos. `src/input.ts` recebe os comandos, `src/flight.ts` simula a nave e a atracagem, `src/camera.ts` anima a nave e a câmara e `src/hud.ts` apresenta os contactos e as ordens. `src/models.ts` gera a nave, os jatos, a estação e os asteroides. `src/sky.ts` desenha o planeta distante e a nebulosa num shader. O mundo resolve colisões entre naves e instalações após cada passo comum. O voo em warp e a atracagem são tratados à parte.

- M alterna os modos. No tático, `src/navigation.ts` fornece a velocidade desejada em relação ao contacto. Approach pede 15 m de folga. Orbit e Keep range usam 50, 120 ou 250 m além do raio do contacto. Stop, Espaço ou mudar de alvo cancelam a ordem. F tem prioridade e atraca na estação local.
- Em modo tático, o botão direito roda a vista e a roda do rato controla o zoom entre 14 e 220 m. Ao regressar ao manual a câmara volta a seguir a nave e mantém-se o alvo selecionado. `tests/navigation.test.ts` cobre distâncias, órbita, paragem e alvos móveis.
- Local Contacts mostra os contactos e distâncias nos dois modos. Em manual, T ou clique esquerdo seleciona o contacto na mira. Manter Ctrl premido mostra o cursor e suspende a direção pelo rato e o ajuste pela roda. Permite clicar na lista, nos botões ou diretamente num contacto. As ordens de navegação ficam no modo tático.
- `src/hud.ts` projeta os contactos visíveis aos sensores e escolhe o centro mais próximo, com tolerância mínima de 6% da altura do ecrã para a mira ou 16 px para o cursor livre. A seleção em cena fica suspensa em warp e durante a atracagem.

- A simulação usa passos de 1/120 s, até 100 ms por fotograma. A velocidade vetorial acompanha a orientação com atraso. A velocidade de rotação determina a inclinação. A câmara suaviza as rotações e aumenta a distância e o campo de visão com a velocidade.
- O deslocamento do rato em relação ao ponto neutro controla a velocidade de rotação sem clicar. Esse ponto começa no centro do ecrã e é redefinido ao largar Ctrl para evitar uma viragem involuntária. Sair da área de voo ou perder o foco centra a direção.
- Q e E rodam a nave para a esquerda e direita a 180°/s. A orientação é um quaternião atualizado nos eixos locais. O ângulo mantém-se ao largar a tecla. A câmara acompanha o roll manual e uma fração da inclinação automática. A aproximação nivela a nave. Os testes cobrem o voo invertido, a conservação do ângulo e o movimento do marcador da estação no Edge.
- As setas sobrepõem-se ao rato no eixo comandado. A/D aplicam velocidade lateral local até 30 m/s. W/S ou a roda ajustam SET entre 0 e 75 m/s. 0 e 1 selecionam os extremos. Shift (145 m/s) e X (−25 m/s) substituem temporariamente a velocidade escolhida. Espaço trava e zera SET. R repõe o voo, preservando a posição se houver carga ou a mais de 500 m da origem. Perder o foco limpa os comandos retidos.
- F inicia ou cancela a aproximação. A curva parte da posição e direção atuais e termina alinhada com +Z na doca fixa. F após a chegada reposiciona a nave 28 m antes da doca.
- `src/curve.ts` porta os pesos cúbicos e a pesquisa binária de distância em 32 segmentos do RPG. A desaceleração é específica do SpaceGame. Os pontos são copiados na construção.
- `tests/curve.test.ts` verifica a curva. `tests/flight.test.ts` cobre inércia, inclinação, boost, travagem, marcha atrás, equivalência a 30 e 120 FPS simulados e conservação da velocidade ao cancelar a aproximação. `tests/browser.mjs` exercita os controlos e a atracagem em Edge. Capturas em `.playwright/flight.jpg` e `.playwright/boost.jpg`.

G abre o mapa e H os serviços. J viaja até ao alvo ou atravessa o portal próximo. K ativa warp livre. A câmara limita o efeito visual da velocidade em warp. Esc abre a pausa. Os painéis suspendem os comandos. Ver [carreiras e viagens](06-careers-travel.md).

## Direção artística low poly

Privilegia silhuetas legíveis, faces planas, painéis claros sobre estruturas escuras, marcações laranja e luzes ciano. Em `src/models.ts` as asas usam painéis afilados e os anéis da estação têm 24 segmentos. Em `src/sky.ts` o shader calcula a cor do planeta por célula triangular. A referência visual é [flight-preview.jpg](../../flight-preview.jpg), capturada em Edge a 1100 × 670.

Por validar em trabalho futuro, medir desempenho em hardware real, testar docas inclinadas e evitar interseções durante a aproximação.
