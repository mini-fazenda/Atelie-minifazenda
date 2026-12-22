# Corpos articulados

A arte das duas vistas dos 11 trajes está em `draw.cjs`. Cada peça é desenhada com curvas SVG e montada em uma prancha WebP transparente sem perda. Os GIFs e o PNG do catálogo continuam disponíveis para compatibilidade e recuperação. O gerador usa os nomes de `matrix.json` e conserva fontes, IDs e calibração de `rigs.js`. A matriz contém as medidas históricas das animações antigas.

## Preparação

1. Use Node com Playwright, Chromium e ImageMagick (comando `convert` com suporte a WebP). Defina CHROMIUM se o executável estiver fora de /usr/bin/chromium.
2. Edite os caminhos em `body/draw.cjs`. As coordenadas são locais ao corpo, com o centro em x=100 e os pés em y=200. Para uma nova roupa, inclua nome e ID na matriz e registre o ID, as fontes e os layouts no catálogo e em rigs.js.
3. Rode `python body/prepare.py` para desenhar e validar as pranchas. Os punhos das mangas acompanham a luva. A camada fold cobre o peito no avanço do braço direito. O quadril cobre a união das pernas. De costas, o braço e a perna mais próximos ficam à direita ao andar para a direita e à esquerda ao andar para a esquerda.
4. Rode `node --test tests/*.cjs` e confira o site com `python body/publish.py site` após extrair os pacotes originais. Copie renderer.js, rigs.js e as pranchas WebP para public/body no jogo. Rode `npm test` e `node tests/body-browser.cjs ../atelie/site` no jogo.

O ciclo de caminhada continua com 138 unidades por volta. O jogo e o editor aplicam a calibração individual sobre a mesma arte. Cabeça, sombra e câmera permanecem externas.
