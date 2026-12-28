# Teacher Claude · aulas de inglês

Plataforma de estudo de inglês americano para brasileiros, do zero absoluto à fluência. Roda como um artifact no claude.ai e usa a conta do Claude de quem abre para o professor de IA, a voz e o microfone.

## O que tem

- **Trilha do zero à fluência:** 7 níveis (Do zero, A1, A2, B1, B2, C1, C2) e 49 blocos de estudo, montados a partir do CEFR, do Cambridge English Grammar Profile, do Core Inventory do British Council/EAQUALS e dos erros mais comuns de brasileiros.
- **Aulas faladas:** cada bloco é uma aula com o professor em 5 etapas (Aquecimento, Aprender, Praticar, Simulação, Teste final), com explicação em português no começo e cada vez mais inglês.
- **Correções:** cada frase do aluno é corrigida com explicação em português, e os erros ficam salvos em "Meus erros".
- **Revisão espaçada:** as palavras e os erros viram flashcards que voltam em 1, 3, 7, 21 e 60 dias.
- **Treino de pronúncia:** o aluno fala a frase no microfone e vê as palavras certas em verde e as erradas em vermelho.
- **Ditado:** o professor fala e o aluno escreve o que ouviu.
- **Meta diária, dias seguidos e medalhas por nível.**
- **Conversa livre e teste de nível.**

## Arquivos

| Arquivo | Para quê |
| --- | --- |
| `index.html` | O app inteiro (HTML, CSS e JavaScript num arquivo só). |
| `stub.js` | Só para teste local: imita o professor, a voz e o microfone do claude.ai. |
| `teste-celular.html` | Página de teste que mostra o app em várias larguras de celular. |
| `abrir-no-celular.html` | Página com o QR code para abrir o app no celular. |

## Testar no computador

O professor só responde dentro do claude.ai. Para testar o visual e os fluxos fora dele, sirva a pasta com qualquer servidor local e abra o `index.html` com o `stub.js` carregado antes do script do app.

## Duas versões

- **No claude.ai** (para quem tem conta do Claude): o professor, a voz e o microfone vêm da conta de quem abre, e o progresso fica salvo na conta.
- **No site** (https://taads.github.io/aulas-ingles/, para quem não tem Claude): o professor vem do servidor em `worker/`, que roda na Cloudflare e chama a camada gratuita do Google Gemini. A voz e o microfone são os do navegador (o microfone funciona melhor no Chrome), e o progresso fica salvo no aparelho.

O app percebe sozinho onde está aberto. No site, o endereço do servidor fica na constante `WEB_API` do `index.html`.

## Servidor do site (`worker/`)

1. Na pasta `worker`, entre na Cloudflare: `npx wrangler login`.
2. Guarde a chave do Gemini (criada em aistudio.google.com) como segredo: `npx wrangler secret put GEMINI_API_KEY`. A chave nunca vai para o código.
3. Publique: `npx wrangler deploy`. O comando mostra o endereço do servidor, que vai na constante `WEB_API`.

Em `wrangler.toml` ficam o site que pode usar o servidor (`ALLOWED_ORIGINS`) e o modelo do Gemini (`MODEL`). O servidor também limita quantas mensagens cada pessoa manda em 10 minutos.
