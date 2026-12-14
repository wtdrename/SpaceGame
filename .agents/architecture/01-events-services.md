# 01 • Eventos, serviços e reutilização

**Proposta.** O protótipo usa referências diretas. Se surgirem vários consumidores independentes, avalia um mapa tipado de eventos por sessão. Usa o EventBus do RPG como referência para a semântica de subscrição. Em TypeScript os tipos genéricos desaparecem em execução, pelo que é necessária uma chave explícita por evento.

Ao destruir uma sessão, remove os ouvintes do DOM, cancela o ciclo de renderização e liberta os recursos Babylon associados. Testa duas inicializações consecutivas e confirma que cada comando é processado uma vez. Se houver pooling, testa a reutilização entre duas naves sem referências residuais.
