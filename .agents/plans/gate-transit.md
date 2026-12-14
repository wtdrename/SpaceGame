# Travessia dos portais

As ondas ficam sempre ativas em cada portal. Confirmado no Edge com a nave parada a 77 m antes do salto. Passaram novamente o build e o teste de browser.

Mostrar a entrada da nave, o rasto de energia e a saída imediata no sistema ligado.

Implementado com uma animação de 2,5 s e cobrança no contacto. Ver [carreiras e viagens](../architecture/06-careers-travel.md).

Passaram os 34 testes de `npm.cmd test`, `npm.cmd run build` e `npm.cmd run test:browser`. Verificada visualmente a passagem de Solara para Helios no Edge. O teste cobre as duas fases, J repetido e F2 durante a passagem. Falta medir desempenho em hardware real e observar as aproximações mais oblíquas. Persiste o aviso de tamanho do Vite.
