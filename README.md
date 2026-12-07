# Painel Clima & Cotação

Painel simples e responsivo com previsão do tempo (5 dias) por cidade ou CEP e cotação de dólar, euro e bitcoin em tempo real.

## Funcionalidades

- Busca de clima por qualquer cidade ou por **CEP** (lembra a última pesquisa)
- Digitou o CEP com ou sem hífen (`01001-000` ou `01001000`)? O painel descobre a cidade pelo CEP e mostra o clima dela, com rua e bairro quando o CEP tiver
- Previsão de 5 dias com temperatura máxima e mínima
- Cotações de USD, EUR e BTC em reais, com variação do dia
- Atualização automática das cotações a cada 60 segundos
- Tema claro e escuro
- Estados de carregamento e tratamento de erros (CEP inválido, CEP não encontrado, sem conexão)

## Como a busca por CEP funciona

1. O [ViaCEP](https://viacep.com.br) devolve o endereço do CEP (cidade, estado, bairro e rua).
2. O geocoding do Open-Meteo localiza a cidade no Brasil. Se existirem cidades com o mesmo nome em estados diferentes, o estado do CEP decide qual usar.
3. O Open-Meteo devolve a previsão para as coordenadas da cidade.

A previsão é da cidade do CEP, não do endereço exato: o ViaCEP não fornece coordenadas de rua.

## Tecnologias

HTML, CSS e JavaScript puro (fetch, async/await, localStorage). Sem frameworks e sem chave de API.

- [Open-Meteo](https://open-meteo.com): geocodificação e previsão do tempo
- [AwesomeAPI](https://docs.awesomeapi.com.br): cotações de moedas
- [ViaCEP](https://viacep.com.br): consulta de endereço por CEP

## Como rodar

Abra o `index.html` no navegador, ou use um servidor local:

```bash
npx serve .
```

## Deploy

https://santzzdashboard.vercel.app/

## Autor

Edmilson Pereira JR (SantzzDev)
