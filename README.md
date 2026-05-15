# Finney Attack

Visualizacao narrativa e interativa do Finney Attack para trabalho de programacao paralela e falhas bizantinas.

## Como abrir

Abra `index.html` no navegador.

## Fluxo mostrado

1. Rede honesta com uma cadeia publica.
2. Atacante minera um bloco privado.
3. Atacante envia uma transacao conflitante ao comerciante.
4. Comerciante aceita cedo, sem confirmacoes suficientes.
5. Atacante publica o bloco privado.
6. A rede reorganiza a cadeia e invalida a transacao do comerciante.

## Observacao

O Finney Attack classico depende da aceitacao com zero confirmacoes. A visualizacao foca nesse caso para ficar mais clara e fiel ao ataque original.
