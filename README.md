# Custo Doce

Aplicativo web (PWA) em português do Brasil para calcular o custo de produção de uma confeitaria — doces e salgados.

Cadastre ingredientes com preço e medidas, monte receitas, some gás ou energia do forno, aparelhos, deslocamento, frete e mão de obra, e veja o custo total, o custo por unidade/kg e um preço de venda com margem de lucro.

Os dados ficam salvos no próprio aparelho. Há backup em JSON e o app funciona offline depois da primeira visita.

## Uso

Endereço público: <https://gilsonbolivar-maker.github.io/DoceCusto/>

No celular ou no computador, use **Instalar app** (ou, no iPhone/iPad, *Adicionar à Tela de Início*) para abrir como aplicativo.

## Desenvolvimento

```bash
bun install
bun run dev
```

A prévia e a publicação usam o caminho `/DoceCusto/`. Para gerar a pasta `dist`:

```bash
bun run build
bun run preview
```

Abra `http://localhost:4173/DoceCusto/`.
