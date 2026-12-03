# Modelo de portfólio full stack: sites, jogos 3D e sistemas (PHP, sem banco de dados)

Site de uma página para quem vende **sites para pequenos negócios** e também faz **jogos 3D** e
**sistemas sob medida**. Visual escuro com laranja e ciano, cantos retos. Tem:

- topo com um título que se reveza e um celular com botões que funcionam (voltar, avançar e abas),
  que troca entre exemplos de sites (mini-páginas de negócios fictícios);
- três "camadas" coloridas (Sites, Sistemas, Jogos) que se empilham ao rolar;
- projetos, "Como funciona" (o que todo site inclui, passo a passo e como contratar), quem faz,
  perguntas frequentes e formulário de contato;
- menu com um traço na seção que está na tela e botões flutuantes (WhatsApp, assistente e voltar ao
  topo) que aparecem e somem conforme a rolagem;
- um **assistente em modo terminal** (botão `?` ou Ctrl+K): responde dúvidas e aceita comandos
  (`ls`, `cat jogos`, `whoami`, `sudo contratar`), tudo no navegador, sem enviar nada a ninguém;
- o assistente sugere "Você quis dizer?" quando há erro de digitação e mostra perguntas relacionadas;
- uma página por serviço (`/servicos/<nome>`), com subpáginas dentro de "Sites e landing pages", política de privacidade (LGPD), página 404, `sitemap.xml`,
  `robots.txt` e `llms.txt`.

Feito com HTML5, CSS3, JavaScript puro e PHP. Não usa banco de dados: o conteúdo fica em
`site/data/site.json` e os textos padrão em `site/includes/textos.php`.

> Este repositório é um **modelo neutro**. Nome, marca, foto, contatos, cidade, projetos, o jogo e o
> sistema de exemplo são para você trocar pelos seus.

## O que precisa

- PHP 8 ou mais novo, com a extensão `mbstring`.
- Hospedagem com Apache/LiteSpeed (o `.htaccess` já vem pronto) ou o servidor embutido do PHP para testar.
- Node.js (opcional), só para rodar os testes: `node --test site/tests/`.

## Rodar no seu computador

```bash
cp site/config.exemplo.php site/config.php
php -S 127.0.0.1:8080 -t site roteador-local.php
```

Abra `http://127.0.0.1:8080`. O `roteador-local.php` imita as regras do `.htaccess`
(bloqueio de pastas internas, `sitemap.xml`, `robots.txt`, páginas de serviço).

## Configurar

1. **`site/config.php`**: domínio do site e e-mail que recebe o formulário de contato.
2. **`site/data/site.json`**: nome, marca, WhatsApp, e-mail, LinkedIn, cidade, texto "Sobre",
   serviços (os três principais ficam em `/servicos/<slug>`; os demais viram subpáginas em
   `/servicos/sites-e-landing-pages/<slug>`; a lista dos principais está em `site/includes/dados.php`), etapas, projetos, perguntas
   frequentes e as respostas do assistente. Depois de editar, confira se o arquivo continua sendo um JSON válido.
   **E-mail do formulário:** muitas hospedagens recusam o `mail()` do PHP. Crie uma caixa de e-mail do seu
   domínio e coloque os dados em `site/data/smtp.json` (fora do git):
   `{"host": "smtp.seudominio.com.br", "porta": 465, "usuario": "noreply@seudominio.com.br", "senha": "..."}`.
3. **Textos das seções, botões, camadas, jogo e sistema de exemplo**: `site/includes/textos.php`.
   Cada linha tem a descrição, o tipo e o texto padrão (o último item). Troque só o texto padrão.
   Procure por `Seu Nome`, `Sua Marca`, `Sua Cidade`, `seu-usuario` e `exemplo.com.br`.
4. **Imagens**: troque `site/assets/img/perfil-*.webp`, `logo-simbolo.svg`, `favicon.svg`, os ícones `.png`,
   `og-image.png` (1200x630), `site/assets/img/projetos/` e `site/assets/img/camadas/`.
5. **Celular de exemplos**: as mini-páginas ficam em `site/exemplos/` (negócios fictícios).
6. **Política de privacidade**: os textos são um **exemplo**. Revise com atenção à LGPD e ao seu caso
   (hospedagem, provedor de e-mail, onde ficam os servidores, dados que você coleta).

## Acessibilidade e movimento

Com "reduzir movimento" ligado no sistema, nada se mexe (sem animações de rolagem, sem troca de título,
sem tela de abertura). O botão "Pausar animações" no rodapé faz o mesmo para quem preferir.

## Segurança

- Nunca envie ao GitHub o `site/config.php`, o `site/data/smtp.json` nem os arquivos de execução de
  `site/data/` (`sal.json`, `tentativas.json`, `eventos.json`, `segredo.json`, `mensagens.json` e os `.lock`).
  O `.gitignore` já cuida disso, mas confira antes de cada envio.
- A política de segurança de conteúdo (CSP) só aceita arquivos do próprio site: nada de CDN nem `style=` no HTML.
- Em produção, ao atualizar o site, não apague os arquivos de `data/` que o servidor criou.

## Estrutura

```
site/                 arquivos publicados no servidor
  index.php           página inicial
  servico.php         página de cada serviço (/servicos/<slug>)
  exemplos/           mini-páginas que aparecem no celular da primeira tela
  includes/           funções e textos padrão (bloqueado no navegador)
  data/site.json      conteúdo do site
  assets/             css, js, fontes, imagens e bibliotecas (assets/vendor)
  tests/              testes do terminal e do assistente (node --test)
roteador-local.php    roteador para testar com o servidor do PHP
```

## Bibliotecas incluídas

- [GSAP](https://gsap.com) e ScrollTrigger (animações de rolagem), sob a licença da GSAP.
- Fontes Inter e JetBrains Mono, licença OFL (arquivos de licença em `site/assets/fonts/`).

## Licença

MIT, © 2026 Lenin Cavichioli Santiago. Veja o arquivo `LICENSE`. Quem usar o modelo pode alterar e vender, desde que
mantenha o aviso de licença. As bibliotecas e fontes acima seguem as licenças delas.
