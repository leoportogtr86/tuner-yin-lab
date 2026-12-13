# Tuner YIN Lab

[Abrir o afinador no GitHub Pages](https://leoportogtr86.github.io/tuner-yin-lab/).

Afinador cromático monofônico e laboratório de DSP em TypeScript. Toque em **Ativar microfone**, permita o acesso e toque uma corda por vez. A tela mostra a nota cromática mais próxima, o desvio em cents e a corda mais próxima na afinação selecionada. **Desativar microfone** libera o dispositivo, assim como sair da página ou trocar de aba.

## Como rodar

Use Node.js 22.12+ e npm.

```bash
npm ci
npm run dev
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
```

O microfone requer localhost ou HTTPS com AudioWorklet. O GitHub Actions roda as verificações em PRs e publica a `main` no Pages. Sem backend ou dependências JavaScript de runtime.

## Arquitetura e algoritmo

- `src/dsp/`: YIN, conversão de notas/cents, afinações e estabilização, sem DOM.
- `src/audio/`: ciclo de vida do microfone, buffer circular e processador. Só frequência e confiança atravessam para a interface.
- `src/ui/`: medidor, histórico de cinco segundos e recuperação de erros.
- `tests/`: sinais sintéticos, frequência, estabilidade, ruído e desempenho.

O [YIN (de Cheveigné e Kawahara)](https://doi.org/10.1121/1.1458024) compara o sinal com cópias atrasadas, normaliza a diferença pela média acumulada (CMNDF), busca um vale abaixo do limiar e refina o período por interpolação parabólica. A frequência é a taxa de amostragem dividida pelo período. O [ADR](docs/adr/0001-yin.md) explica a janela, o limiar e o orçamento.

O microfone não é reproduzido nos alto-falantes. O áudio não é gravado, salvo ou enviado. Os buffers do algoritmo ficam em memória e o gráfico mantém apenas leituras temporárias de cents.

## Limitações e próximos passos

- Toque uma corda por vez. Acordes, ruído, clipping e uma fundamental quase ausente ainda podem causar leituras instáveis ou erro de oitava.
- A faixa de 60–1200 Hz inclui o Si grave usual de sete cordas (~61,7 Hz), mas os alvos do MVP são de seis cordas.
- O desvio é em relação à **nota cromática exibida**, não à corda sugerida. Confira a nota-alvo antes de considerar a corda afinada.
- O benchmark mede DSP, não latência do microfone nem desempenho em todos os celulares. Próximos passos: medir ataques reais e comparar aparelhos e interfaces.

Licença MIT.
