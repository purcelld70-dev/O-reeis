# Caio Murder Adventure 1

**CMA 1 - 01.212.06** é um jogo independente de terror em primeira pessoa. Investigue o CADI durante cinco noites, reúna as evidências e sobreviva às aparições de Caio. A campanha tem modos Normal e Difícil, controles de toque e teclado e textos em português brasileiro e inglês.

[Jogar no navegador](https://five-nights-at-caio.dancingsun4.chatgpt.site/) · [Execuções do build de iOS](https://github.com/purcelld70-dev/O-reeis/actions/workflows/ios-unsigned.yml)

## Rodar o jogo no computador

Na raiz do repositório, execute o comando e abra `http://localhost:8080` no navegador com WebGL 2.

```sh
python3 -m http.server 8080 --directory dist
```

Os módulos JavaScript, as texturas, as fontes e a fantasia articulada de Caio estão em `dist/`. O código do aplicativo Android fica em `android/`. A versão iOS usa o mesmo conteúdo local dentro de uma WKWebView, com o projeto nativo em `ios/`.

## Baixar o IPA sem assinatura

Abra **Actions → IPA sem assinatura**, escolha uma execução concluída e baixe **CMA-1-01.212.06-iOS-unsigned** em *Artifacts*. Extraia o ZIP para obter o IPA. O build de dispositivo atende a iPhone e iPad com iOS ou iPadOS 16.4 ou posterior. Para instalar em um aparelho comum, assine o IPA com um certificado e um perfil de provisionamento válidos.

O workflow também pode ser executado manualmente em **Run workflow**. Para reproduzir em um Mac com Xcode 16, Node.js 22 e as ferramentas de linha de comando do Xcode, execute:

```sh
bash scripts/ipa-sem-assinatura.sh
```

O script grava o IPA em `build/`. Antes de disponibilizá-lo, confere a arquitetura arm64, a plataforma iPhoneOS, a ausência de assinatura e a igualdade dos recursos embarcados com os arquivos deste repositório.

## Créditos

| Função | Créditos |
| --- | --- |
| Ideia de jogo | Enzo Manoel, Davi Chaves e Kauã |
| Ajudantes | Davi Menezes, Claude IA e CHAT GPT |
| História | Enzo Manoel e Kauã |
| Jogo | Temporariamente feito pelo Claude IA, mas com planejamento de ser lançado no Roblox futuramente. |

## Licenças

O código próprio do jogo e os scripts de compilação usam a licença MIT. [Licença do código](LICENSE)

Three.js tem sua própria licença MIT. As fontes mantêm as licenças distribuídas junto dos arquivos. As fontes de geometria e texturas CC0 estão identificadas nos créditos de recursos. A licença do código não redefine direitos sobre a história, personagens ou arte. [Three.js](dist/vendor/THREE-LICENSE) · [Créditos dos recursos](dist/assets/CREDITOS-RECURSOS.txt)
