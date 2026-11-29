# Painel Clima & Cotação

Painel simples e responsivo com previsão do tempo (5 dias) e cotação de dólar, euro e bitcoin em tempo real.

## Funcionalidades

- Busca de clima por qualquer cidade (lembra a última pesquisada)
- Previsão de 5 dias com temperatura máxima e mínima
- Cotações de USD, EUR e BTC em reais, com variação do dia
- Atualização automática das cotações a cada 60 segundos
- Tema claro e escuro
- Estados de carregamento e tratamento de erros

## Tecnologias

HTML, CSS e JavaScript puro (fetch, async/await, localStorage). Sem frameworks e sem chave de API.

- [Open-Meteo](https://open-meteo.com): geocodificação e previsão do tempo
- [AwesomeAPI](https://docs.awesomeapi.com.br): cotações de moedas

## Como rodar

Abra o `index.html` no navegador, ou use um servidor local:

```bash
npx serve .
```

## Deploy

Suba o repositório no GitHub e importe na [Vercel](https://vercel.com). Não precisa de configuração.

## Autor

Edmilson Pereira JR (SantzzDev)
