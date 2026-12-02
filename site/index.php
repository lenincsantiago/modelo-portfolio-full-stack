<?php
declare(strict_types=1);
require __DIR__ . '/includes/dados.php';
// O formulário leva um token com validade (12 h): o navegador pode guardar a página, mas confere com o
// servidor antes de reaproveitá-la, e caches compartilhados (de hospedagem ou provedor) não a guardam
header('Cache-Control: private, no-cache');

$site = carregar_dados();
$lista = static fn(string $k): array => array_values(array_filter((array) ($site[$k] ?? []), 'is_array'));
$servicos = $lista('servicos');
$segmentos = array_values(array_filter($lista('segmentos'), fn($g) => trim((string) ($g['titulo'] ?? '')) !== ''));
$processo = $lista('processo');
$depoimentos = $lista('depoimentos');
$faq = $lista('faq');
// Ícones da barra de status dos iPhones desenhados na página (sinal, wi-fi e bateria)
$iconesStatus = '<span class="ce-icones"><svg class="ce-i-sinal" viewBox="0 0 18 12" focusable="false"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg><svg class="ce-i-wifi" viewBox="0 0 16 12" focusable="false"><path d="M8 2.6c2.3 0 4.4.9 6 2.4l1.2-1.2A10.2 10.2 0 0 0 8 .9C5.2.9 2.6 2 .8 3.8L2 5a8.5 8.5 0 0 1 6-2.4Z"/><path d="M8 6.1c1.3 0 2.5.5 3.5 1.4l1.2-1.2A6.7 6.7 0 0 0 8 4.4c-1.8 0-3.5.7-4.7 1.9l1.2 1.2c1-.9 2.2-1.4 3.5-1.4Z"/><path d="M8 9.6 10 7.9a3.2 3.2 0 0 0-4 0Z"/></svg><svg class="ce-i-bateria" viewBox="0 0 27 13" focusable="false"><rect x=".5" y=".5" width="23" height="12" rx="3.6" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2.2"/><path d="M25 4.5v4c.8-.3 1.4-1.1 1.4-2s-.6-1.7-1.4-2Z" opacity=".45"/></svg></span>';
$projetos = $lista('projetos');
$frases = array_values(array_filter((array) ($site['frases'] ?? []), fn($f) => is_string($f) && $f !== ''));
$fraseFinal = $frases ? $frases[count($frases) - 1] : '';
$wa = wa_link($site, (string) ($site['msg_wa'] ?? ''));
$url = static fn(string $k): string => validar_url(t($k)) ?? '#';

$grafo = [];
if ($faq) {
    $grafo[] = [
        '@type'      => 'FAQPage',
        'mainEntity' => array_map(fn($f) => [
            '@type'          => 'Question',
            'name'           => (string) ($f['pergunta'] ?? ''),
            'acceptedAnswer' => ['@type' => 'Answer', 'text' => (string) ($f['resposta'] ?? '')],
        ], $faq),
    ];
}

// Aviso do formulário: só valores da lista abaixo são aceitos (o texto vem do catálogo, nunca da URL)
$status = get_txt('contato', 10);
$msgContato = [
    'ok'      => ['sucesso', t('aviso_ok')],
    'erro'    => ['falha', t('aviso_erro')],
    'campos'  => ['falha', t('aviso_campos')],
    'limite'  => ['falha', t('aviso_limite')],
    'expirou' => ['falha', t('aviso_expirou')],
];
$aviso = $msgContato[$status] ?? null;

$titulo = t('seo_titulo_inicio');
$descricao = descricao_meta(t('seo_descricao_inicio') !== '' ? t('seo_descricao_inicio') : (string) ($site['seo']['descricao'] ?? ''), t('serv_descricao_extra'));
$pagina = 'inicio';
$canonico = 'index.php';
include __DIR__ . '/includes/cabecalho.php';
?>
    <main id="conteudo" tabindex="-1">
        <?php // Letreiro de LED: a mesma informação está no resto da página, então é só decoração para leitores de tela ?>
        <div class="letreiro" aria-hidden="true"><div class="letreiro-faixa"><?php for ($volta = 0; $volta < 2; $volta++): ?><?php foreach (array_filter(array_map('trim', explode('·', t('letreiro_itens')))) as $item): ?><span class="letreiro-item"><?= e($item) ?></span><?php endforeach; ?><?php endfor; ?></div></div>
        <section id="inicio" class="topo-hero" aria-labelledby="titulo-principal">
            <div class="hero-texto">
                <?php // Título que se reveza (cyber.js): leitores de tela e Google ficam com o título original
                $titulo = t('hero_titulo');
                $finais = array_filter(array_map('trim', explode('·', t('hero_titulo_finais'))));
                if ($finais && str_starts_with($titulo, 'Sites para ')): ?>
                <h1 id="titulo-principal" aria-label="<?= e($titulo) ?>">Sites para <span class="troca" data-finais="<?= e(implode('·', $finais)) ?>"><span class="ativo"><?= e(substr($titulo, strlen('Sites para '))) ?></span></span></h1>
                <?php else: ?>
                <h1 id="titulo-principal"><?= e($titulo) ?></h1>
                <?php endif; ?>
                <p class="hero-resumo"><?= e(t('hero_texto')) ?> <span class="hero-extra"><?= e(t('hero_extra')) ?></span></p>
                <div class="botoes">
                    <a href="<?= e($wa) ?>" <?= LINK_EXTERNO ?> class="btn btn-sol" data-evento="whatsapp_topo"><?= e(t('btn_hero')) ?></a>
                    <?php // A seção de projetos sempre existe (o jogo e o software entram mesmo sem sites no painel) ?>
                    <a href="#projetos" class="btn btn-linha"><?= e(t('btn_ver_projetos')) ?></a>
                </div>
                <?php // Cada parte separada por "·" no painel vira um item da lista, com um ✓ na frente ?>
                <ul class="hero-nota"><?php foreach (array_filter(array_map('trim', explode('·', t('hero_nota')))) as $parte): ?><li><?= e($parte) ?></li><?php endforeach; ?></ul>
            </div>

            <?php // Exemplos de sites de negócios de vários ramos, num iPhone com a barra do Safari: cada exemplo é uma mini-página
                  // de verdade (pasta exemplos/) mostrada num iframe reduzido. Só o primeiro iframe tem src; os outros guardam o
                  // endereço em data-src e o main.js carrega quando for a vez deles. Sem JavaScript, fica só a padaria, parada. ?>
            <div class="celular-exemplo" role="group" aria-roledescription="carrossel" aria-label="Exemplos de sites para empresas e profissionais de vários ramos">
                <div class="ce-moldura">
                    <div class="ce-iphone">
                        <div class="ce-tela">
                            <div class="ce-status" aria-hidden="true">
                                <span class="ce-hora"><?= e(date('H:i')) ?></span>
                                <?= $iconesStatus ?>
                            </div>
                            <span class="ce-ilha" aria-hidden="true"></span>
                            <div class="ce-chrome" aria-hidden="true">
                                <span class="ce-campo">
                                    <svg class="ce-i-busca" viewBox="0 0 16 16" focusable="false"><path d="M2 4.2h6.2M2 8h4.4M2 11.8h6.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12.2 2.6l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" fill="currentColor"/></svg>
                                    <span class="ce-endereco" translate="no">fornadadourada.com</span>
                                    <svg class="ce-i-compartilhar" viewBox="0 0 16 16" focusable="false"><path d="M8 10V1.8M5.2 4.4L8 1.6l2.8 2.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.2 6.4H4.3a1 1 0 0 0-1 1v5.5a1 1 0 0 0 1 1h7.4a1 1 0 0 0 1-1V7.4a1 1 0 0 0-1-1h-.9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                                </span>
                            </div>

                            <?php // Grade de abas (como no Chrome): o main.js monta os cartões e a usa só na troca de exemplo ?>
                            <div class="ce-abas" aria-hidden="true">
                                <div class="ce-abas-topo">
                                    <svg class="ce-i-lupa" viewBox="0 0 16 16" focusable="false"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.6 10.6L14 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
                                    <span class="ce-seg">
                                        <span class="ce-seg-item"><svg viewBox="0 0 16 16" focusable="false"><path d="M2.4 8.6h11.2M4.6 8.6l1.1-4a1 1 0 0 1 1-.7h2.6a1 1 0 0 1 1 .7l1.1 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><circle cx="5" cy="11.4" r="1.6" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="11" cy="11.4" r="1.6" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></span>
                                        <span class="ce-seg-item ce-seg-ativo"><span class="ce-abas-n ce-abas-n-grade">7</span></span>
                                        <span class="ce-seg-item"><svg viewBox="0 0 16 16" focusable="false"><rect x="2.6" y="2.6" width="4.4" height="4.4" rx="1" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="9" y="2.6" width="4.4" height="4.4" rx="1" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="2.6" y="9" width="4.4" height="4.4" rx="1" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="9" y="9" width="4.4" height="4.4" rx="1" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></span>
                                    </span>
                                    <svg class="ce-i-mais" viewBox="0 0 16 16" focusable="false"><circle cx="3" cy="8" r="1.3" fill="currentColor"/><circle cx="8" cy="8" r="1.3" fill="currentColor"/><circle cx="13" cy="8" r="1.3" fill="currentColor"/></svg>
                                </div>
                                <div class="ce-abas-janela"><div class="ce-abas-lista"></div></div>
                                <div class="ce-abas-baixo">
                                    <span class="ce-abas-novo"><svg viewBox="0 0 16 16" focusable="false"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>
                                    <button type="button" class="ce-abas-ok">Concluído</button>
                                </div>
                            </div>

                            <div class="ce-site ce-padaria ativo" data-endereco="fornadadourada.com" role="img" aria-label="Exemplo de site da padaria Fornada Dourada no celular: horário das fornadas, aberto agora, produtos mais pedidos e botão para pedir pelo WhatsApp.">
                                <span class="ce-espera" aria-hidden="true"><b>Fornada Dourada</b><small>fornadadourada.com</small></span>
                                <iframe class="ce-quadro" width="390" height="844" title="Site de exemplo da padaria Fornada Dourada" loading="lazy" tabindex="-1" src="exemplos/fornada-dourada.html" data-src="exemplos/fornada-dourada.html"></iframe>
                            </div>

                            <div class="ce-site ce-advocacia" data-endereco="prumoadvocacia.com" role="img" aria-hidden="true" aria-label="Exemplo de site do escritório Prumo Advocacia no celular: frase de apresentação, áreas de atuação, atendimento presencial e online e botão para agendar consulta.">
                                <span class="ce-espera" aria-hidden="true"><b>Prumo Advocacia</b><small>prumoadvocacia.com</small></span>
                                <iframe class="ce-quadro" width="390" height="844" title="Site de exemplo do escritório Prumo Advocacia" loading="lazy" tabindex="-1" data-src="exemplos/prumo-advocacia.html"></iframe>
                            </div>

                            <div class="ce-site ce-clinica" data-endereco="clinicaalecrim.com" role="img" aria-hidden="true" aria-label="Exemplo de site da Clínica Alecrim no celular: agendamento online, especialidades, horários de atendimento e botão para marcar consulta.">
                                <span class="ce-espera" aria-hidden="true"><b>Clínica Alecrim</b><small>clinicaalecrim.com</small></span>
                                <iframe class="ce-quadro" width="390" height="844" title="Site de exemplo da Clínica Alecrim" loading="lazy" tabindex="-1" data-src="exemplos/clinica-alecrim.html"></iframe>
                            </div>

                            <div class="ce-site ce-barbearia" data-endereco="dombigode.com" role="img" aria-hidden="true" aria-label="Exemplo de site da Barbearia Dom Bigode no celular: horário, tabela de preços dos serviços e botão para agendar horário.">
                                <span class="ce-espera" aria-hidden="true"><b>Dom Bigode</b><small>dombigode.com</small></span>
                                <iframe class="ce-quadro" width="390" height="844" title="Site de exemplo da Barbearia Dom Bigode" loading="lazy" tabindex="-1" data-src="exemplos/dom-bigode.html"></iframe>
                            </div>

                            <div class="ce-site ce-pet" data-endereco="lambeijopet.com" role="img" aria-hidden="true" aria-label="Exemplo de site do pet shop Lambeijo no celular: banho, tosa, veterinário, leva e traz grátis e botão para agendar banho.">
                                <span class="ce-espera" aria-hidden="true"><b>Lambeijo Pet</b><small>lambeijopet.com</small></span>
                                <iframe class="ce-quadro" width="390" height="844" title="Site de exemplo do pet shop Lambeijo" loading="lazy" tabindex="-1" data-src="exemplos/lambeijo-pet.html"></iframe>
                            </div>

                            <div class="ce-site ce-salao" data-endereco="cachoecor.com" role="img" aria-hidden="true" aria-label="Exemplo de site do salão Cacho &amp; Cor no celular: serviços com duração, escolha do dia na agenda e botão para escolher horário.">
                                <span class="ce-espera" aria-hidden="true"><b>Cacho &amp; Cor</b><small>cachoecor.com</small></span>
                                <iframe class="ce-quadro" width="390" height="844" title="Site de exemplo do salão Cacho &amp; Cor" loading="lazy" tabindex="-1" data-src="exemplos/cacho-e-cor.html"></iframe>
                            </div>

                            <div class="ce-site ce-oficina" data-endereco="chavemestra.com" role="img" aria-hidden="true" aria-label="Exemplo de site da oficina Chave Mestra no celular: orçamento antes do conserto, serviços, horário e botão para pedir orçamento.">
                                <span class="ce-espera" aria-hidden="true"><b>Chave Mestra</b><small>chavemestra.com</small></span>
                                <iframe class="ce-quadro" width="390" height="844" title="Site de exemplo da oficina Chave Mestra" loading="lazy" tabindex="-1" data-src="exemplos/chave-mestra.html"></iframe>
                            </div>

                            <div class="ce-rodape">
                                <button type="button" class="ce-nav ce-voltar" aria-label="Voltar para a aba anterior" aria-disabled="true"><svg aria-hidden="true" viewBox="0 0 20 20" focusable="false"><path d="M16 10H4.5M9.5 4.6L4.2 10l5.3 5.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
                                <button type="button" class="ce-nav ce-avancar" aria-label="Avançar para a próxima aba" aria-disabled="true"><svg aria-hidden="true" viewBox="0 0 20 20" focusable="false"><path d="M4 10h11.5M10.5 4.6L15.8 10l-5.3 5.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
                                <span class="ce-rodape-novo" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>
                                <button type="button" class="ce-nav ce-ver-abas" aria-label="Ver as 7 abas abertas" aria-expanded="false"><span aria-hidden="true" class="ce-abas-n ce-abas-n-barra">7</span></button>
                                <svg aria-hidden="true" viewBox="0 0 20 20" focusable="false"><circle cx="4" cy="10" r="1.5" fill="currentColor"/><circle cx="10" cy="10" r="1.5" fill="currentColor"/><circle cx="16" cy="10" r="1.5" fill="currentColor"/></svg>
                            </div>

                            <span class="ce-inicio" aria-hidden="true"></span>
                        </div>
                    </div>
                </div>
                <div class="ce-pontos" role="group" aria-label="Escolher exemplo de site">
                    <button type="button" class="ce-ponto" aria-label="Padaria"></button>
                    <button type="button" class="ce-ponto" aria-label="Advocacia"></button>
                    <button type="button" class="ce-ponto" aria-label="Clínica"></button>
                    <button type="button" class="ce-ponto" aria-label="Barbearia"></button>
                    <button type="button" class="ce-ponto" aria-label="Pet shop"></button>
                    <button type="button" class="ce-ponto" aria-label="Salão de beleza"></button>
                    <button type="button" class="ce-ponto" aria-label="Oficina mecânica"></button>
                    <?php // O botão de pausa já vem no HTML para aparecer junto com as bolinhas; o main.js só liga o clique ?>
                    <button type="button" class="ce-pausa" aria-pressed="false" aria-label="Pausar a troca dos exemplos e do título"><svg class="i-pausar" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12"/><rect x="9.5" y="2" width="3.5" height="12"/></svg><svg class="i-tocar" viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="2" width="3" height="12"/><rect x="7" y="4" width="3" height="8"/><rect x="10" y="6" width="2.5" height="4"/></svg></button>
                </div>
                <p class="ce-legenda"><?= e(t('celular_legenda')) ?></p>
            </div>
        </section>

        <?php // Ordem: promessa (topo) → as três frentes → projetos (a prova) → problema e ramos → o que todo site inclui → como funciona e como contratar → quem faz → perguntas → contato ?>
        <?php // Três camadas: cada frente com a sua cor e a sua prova real. No computador a seção fica presa e a rolagem troca de camada (cyber.js) ?>
        <section id="camadas" class="camadas" aria-labelledby="t-camadas">
            <h2 id="t-camadas" class="sr-only"><?= e(t('camadas_titulo')) ?></h2>
            <article id="camada-web" class="camada camada-web" aria-labelledby="t-web">
                <div class="camada-texto">
                    <p class="camada-rot" aria-hidden="true">// web</p>
                    <h3 id="t-web"><?= e(t('web_titulo')) ?></h3>
                    <p><?= e(t('web_texto')) ?></p>
                    <ul class="camada-itens"><?php foreach (array_filter(array_map('trim', explode('·', t('web_itens')))) as $item): ?><li><?= e($item) ?></li><?php endforeach; ?></ul>
                    <p class="botoes"><a href="<?= e($wa) ?>" <?= LINK_EXTERNO ?> class="btn btn-tinta" data-evento="whatsapp_camadas"><?= e(t('web_botao')) ?></a> <a href="#contratar" class="btn-texto"><?= e(t('web_botao2')) ?> <span aria-hidden="true">↓</span></a></p>
                </div>
                <div class="camada-visual web-telas">
                    <?php // Três iPhones com a barra do Chrome (tudo desenho), sem horário
                    foreach (['clinica-alecrim' => 'clinicaalecrim.com', 'dom-bigode' => 'dombigode.com', 'lambeijo-pet' => 'lambeijopet.com'] as $tela => $endereco): ?>
                    <div class="web-fone fone-<?= $tela ?>" aria-hidden="true">
                        <div class="ce-iphone">
                            <div class="fone-tela">
                                <div class="ce-status"><?= $iconesStatus ?></div>
                                <span class="ce-ilha"></span>
                                <div class="ce-chrome"><span class="ce-campo"><svg class="ce-i-busca" viewBox="0 0 16 16" focusable="false"><path d="M2 4.2h6.2M2 8h4.4M2 11.8h6.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12.2 2.6l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" fill="currentColor"/></svg><span class="ce-endereco" translate="no"><?= $endereco ?></span><svg class="ce-i-compartilhar" viewBox="0 0 16 16" focusable="false"><path d="M8 10V1.8M5.2 4.4L8 1.6l2.8 2.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.2 6.4H4.3a1 1 0 0 0-1 1v5.5a1 1 0 0 0 1 1h7.4a1 1 0 0 0 1-1V7.4a1 1 0 0 0-1-1h-.9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>
                                <div class="fone-pagina"><img src="assets/img/camadas/<?= $tela ?>.webp" alt="" width="300" height="650" loading="lazy" decoding="async"></div>
                                <div class="ce-rodape"><svg viewBox="0 0 20 20" focusable="false"><path d="M16 10H4.5M9.5 4.6L4.2 10l5.3 5.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><svg class="ce-i-fraco" viewBox="0 0 20 20" focusable="false"><path d="M4 10h11.5M10.5 4.6L15.8 10l-5.3 5.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="ce-rodape-novo"><svg viewBox="0 0 16 16" focusable="false"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span><span class="ce-abas-n ce-abas-n-barra">1</span><svg viewBox="0 0 20 20" focusable="false"><circle cx="4" cy="10" r="1.5" fill="currentColor"/><circle cx="10" cy="10" r="1.5" fill="currentColor"/><circle cx="16" cy="10" r="1.5" fill="currentColor"/></svg></div>
                            </div>
                        </div>
                    </div>
                    <?php endforeach; ?>
                    <p class="web-legenda"><?= e(t('celular_legenda')) ?></p>
                </div>
            </article>
            <article id="camada-software" class="camada camada-software" aria-labelledby="t-soft">
                <div class="camada-texto">
                    <p class="camada-rot" aria-hidden="true">// software</p>
                    <h3 id="t-soft"><?= e(t('soft_titulo')) ?></h3>
                    <p><?= e(t('soft_texto')) ?></p>
                    <p class="botoes"><a href="<?= e(wa_link($site, t('soft_wa_msg'))) ?>" <?= LINK_EXTERNO ?> class="btn btn-tinta" data-evento="whatsapp_camadas"><?= e(t('soft_botao')) ?></a> <a href="<?= e(url_servico('software-sob-medida')) ?>" class="btn-texto"><?= e(t('camada_detalhes')) ?><span class="sr-only">: <?= e(t('soft_titulo')) ?></span> <span aria-hidden="true">→</span></a></p>
                </div>
                <?php // Fragmento do Sistema Exemplo com dados inventados (o CRM de verdade guarda dados de pessoas reais: nada dele vem para cá) ?>
                <figure class="camada-visual painel" data-ui data-painel>
                    <div class="painel-topo"><b>Sistema Exemplo</b><span>funil · esta semana</span></div>
                    <div class="painel-numeros">
                        <p><span data-conta="38">38</span><small>contatos</small></p>
                        <p><span data-conta="12">12</span><small>quentes</small></p>
                        <p><span data-conta="5">5</span><small>propostas</small></p>
                        <p><span data-conta="2">2</span><small>fechados</small></p>
                    </div>
                    <div class="painel-barras" role="img" aria-label="Contatos por dia na semana: 3, 5, 4, 7, 6, 9 e 4">
                        <?php foreach ([3, 5, 4, 7, 6, 9, 4] as $i => $v): ?><span><i><?= ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'][$i] ?></i></span><?php endforeach; ?>
                    </div>
                    <table class="painel-tabela">
                        <caption class="sr-only">Exemplos de contatos no funil</caption>
                        <thead><tr><th scope="col">Negócio</th><th scope="col">Ramo</th><th scope="col">Situação</th></tr></thead>
                        <tbody>
                            <tr><td>Padaria Exemplo</td><td>Alimentação</td><td><span class="et et-quente">quente</span></td></tr>
                            <tr><td>Oficina Modelo</td><td>Automotivo</td><td><span class="et et-morno">morno</span></td></tr>
                            <tr><td>Clínica Fictícia</td><td>Saúde</td><td><span class="et et-frio">frio</span></td></tr>
                        </tbody>
                    </table>
                    <figcaption><?= e(t('soft_nota')) ?></figcaption>
                </figure>
            </article>
            <article id="camada-games" class="camada camada-games" aria-labelledby="t-games">
                <div class="camada-texto">
                    <p class="camada-rot" aria-hidden="true">// games</p>
                    <h3 id="t-games"><?= e(t('games_titulo')) ?></h3>
                    <p><?= e(t('games_texto')) ?></p>
                    <p class="botoes"><a href="<?= e($url('games_url')) ?>" <?= LINK_EXTERNO ?> class="btn btn-tinta"><?= e(t('games_jogar')) ?><span class="sr-only"> (abre em nova aba)</span></a> <a href="<?= e(wa_link($site, t('games_wa_msg'))) ?>" <?= LINK_EXTERNO ?> class="btn btn-tinta btn-tinta-linha" data-evento="whatsapp_camadas"><?= e(t('games_botao')) ?></a> <a href="<?= e(url_servico('jogos-3d')) ?>" class="btn-texto"><?= e(t('camada_detalhes')) ?><span class="sr-only">: <?= e(t('games_titulo')) ?></span> <span aria-hidden="true">→</span></a></p>
                </div>
                <div class="camada-visual jogo">
                    <img class="jogo-capa" src="assets/img/camadas/jogo-exemplo-lua.webp" srcset="assets/img/camadas/jogo-exemplo-lua-560.webp 560w, assets/img/camadas/jogo-exemplo-lua-800.webp 800w, assets/img/camadas/jogo-exemplo-lua.webp 1100w" sizes="(min-width: 1024px) 45vw, 92vw" alt="O módulo do Jogo Exemplo pousando na Lua, ao lado da base" width="1100" height="619" loading="lazy" decoding="async">
                </div>
            </article>
        </section>

        <section id="projetos" class="secao reveal" aria-labelledby="t-projetos">
            <h2 id="t-projetos"><?= e(t('sec_projetos')) ?></h2>
            <?php $nivelTitulo = 3;
            // Na home: até 3 sites do painel + o software e o jogo (textos no painel); a lista completa de sites fica em projetos.php
            $todosProjetos = $projetos;
            $extras = [
                ['categoria' => 'software', 'nome' => t('proj_leads_nome'), 'tipo' => t('proj_leads_tipo'), 'descricao' => t('proj_leads_desc'), 'imagem' => 'assets/img/projetos/sistema-exemplo.webp'],
                ['categoria' => 'jogos', 'nome' => t('proj_astro_nome'), 'tipo' => t('proj_astro_tipo'), 'descricao' => t('proj_astro_desc'), 'url' => t('games_url'), 'imagem' => 'assets/img/projetos/jogo-exemplo.webp', 'botao' => t('games_jogar')],
            ];
            $projetos = array_merge(array_slice($todosProjetos, 0, 3), $extras); ?>
            <div class="filtro" role="group" aria-label="<?= e(t('proj_filtro_rotulo')) ?>" data-filtro hidden>
                <?php foreach (['todos' => 'proj_filtro_todos', 'sites' => 'proj_filtro_sites', 'software' => 'proj_filtro_soft', 'jogos' => 'proj_filtro_jogos'] as $cat => $chave): ?>
                <button type="button" data-cat="<?= $cat ?>" aria-pressed="<?= $cat === 'todos' ? 'true' : 'false' ?>"><?= e(t($chave)) ?></button>
                <?php endforeach; ?>
            </div>
            <?php include __DIR__ . '/includes/projetos-lista.php';
            $projetos = $todosProjetos; ?>
            <?php // Com 2 ou mais sites aparece "Ver todos" (projetos.php); com só 1, o aviso de que vêm mais ?>
            <?php if (count($projetos) > 1): ?>
                <p class="projetos-todos"><a href="projetos" class="btn btn-linha"><?= e(t('btn_ver_todos')) ?> →</a></p>
            <?php endif; ?>
        </section>

        <?php if ($depoimentos): ?>
        <section id="depoimentos" class="secao reveal" aria-labelledby="t-depoimentos">
            <h2 id="t-depoimentos"><?= e(t('sec_depoimentos')) ?></h2>
            <div class="depoimentos">
                <?php foreach ($depoimentos as $d): ?>
                <figure class="depoimento">
                    <blockquote>“<?= e($d['texto'] ?? '') ?>”</blockquote>
                    <figcaption><strong><?= e($d['nome'] ?? '') ?></strong><?php if (!empty($d['negocio'])): ?> · <?= e($d['negocio']) ?><?php endif; ?></figcaption>
                </figure>
                <?php endforeach; ?>
            </div>
        </section>
        <?php endif; ?>

        <?php // O problema do cliente: a frase de destaque é o título de verdade ?>
        <section id="problema" class="secao reveal" aria-labelledby="t-problema">
            <h2 class="destaque" id="t-problema"><?= e(t('dor_titulo')) ?></h2>
            <p class="lead"><?= e(t('dor_texto')) ?></p>
            <div class="comparativo">
                <?php foreach (['ruim', 'bom'] as $lado): ?>
                <div class="comp-coluna comp-<?= $lado ?>">
                    <h3><?= e(t('dor_' . $lado . '_titulo')) ?></h3>
                    <ul>
                        <?php foreach (array_filter(array_map('trim', explode('·', t('dor_' . $lado . '_itens')))) as $item): ?>
                        <li><svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><?= $lado === 'bom' ? '<path d="M4 10.5l4 4 8-9"/>' : '<path d="M5 5l10 10M15 5L5 15"/>' ?></svg><span><?= e($item) ?></span></li>
                        <?php endforeach; ?>
                    </ul>
                </div>
                <?php endforeach; ?>
            </div>
        </section>

        <?php if ($segmentos): ?>
        <section id="para-quem" class="secao reveal" aria-labelledby="t-para-quem">
            <h2 id="t-para-quem"><?= e(t('sec_para_quem')) ?></h2>
            <p class="lead"><?= e(t('seg_intro')) ?></p>
            <?php // Lista simples para quem está sem JavaScript; o main.js a esconde e monta o seletor a partir dela ?>
            <div class="seg" data-seg data-grupo="<?= e(t('seg_grupo')) ?>" data-botao="<?= e(t('seg_botao')) ?>">
                <ul class="seg-lista">
                    <?php foreach ($segmentos as $g):
                        $ramo = mb_strtolower(trim((string) ($g['titulo'] ?? ''))); ?>
                    <li data-ramo="<?= e($ramo) ?>" data-wa="<?= e(wa_link($site, t('seg_msg', ['ramo' => $ramo]))) ?>">
                        <strong><?= e((string) ($g['titulo'] ?? '')) ?></strong>
                        <span><?= e((string) ($g['texto'] ?? '')) ?></span>
                    </li>
                    <?php endforeach; ?>
                </ul>
            </div>
        </section>
        <?php endif; ?>

        <?php // As três ofertas já são os blocos coloridos; aqui fica só o que vem junto com todo site
        $partes = array_values(array_filter($servicos, fn($s) => !empty($s['slug']) && eh_subpagina((string) $s['slug'])));
        if ($partes): ?>
        <section id="servicos" class="secao reveal" aria-labelledby="t-servicos">
            <h2 id="t-servicos"><?= e(t('serv_partes_titulo')) ?></h2>
            <div class="partes-site">
                <ul>
                    <?php foreach ($partes as $s): ?>
                    <li><a href="<?= e(url_servico((string) $s['slug'])) ?>"><?= e((string) ($s['titulo'] ?? '')) ?></a><span><?= e((string) ($s['texto'] ?? '')) ?></span></li>
                    <?php endforeach; ?>
                </ul>
            </div>
            <p><a class="mais-servico" href="<?= e(url_servico(SERVICO_PAI)) ?>"><?= e(t('btn_detalhes_servico')) ?><span class="sr-only">: <?= e(t('web_titulo')) ?></span></a></p>
        </section>
        <?php endif; ?>

        <section id="processo" class="secao reveal" aria-labelledby="t-processo">
            <h2 id="t-processo"><?= e(t($processo ? 'sec_processo' : 'sec_contratar')) ?></h2>
            <?php if ($processo): ?>
            <ol class="etapas">
                <?php foreach ($processo as $i => $etapa): ?>
                <li class="etapa">
                    <span class="etapa-num" aria-hidden="true"><?= str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT) ?></span>
                    <h3><?= e($etapa['titulo'] ?? '') ?></h3>
                    <p><?= e($etapa['texto'] ?? '') ?></p>
                </li>
                <?php endforeach; ?>
            </ol>
            <?php endif; ?>
            <div id="contratar" class="contratar-bloco">
                <h3 class="contratar-titulo" id="t-contratar"><?= e(t('sec_contratar')) ?></h3>
                <p class="lead"><?= e(t('contratar_intro')) ?></p>
                <p class="outras-frentes"><?= e(t('outras_frentes')) ?></p>
                <div class="modelos">
                    <div class="modelo">
                        <p class="modelo-nome"><?= e(t('mod1_nome')) ?></p>
                        <p><?= e(t('mod1_texto')) ?></p>
                    </div>
                    <div class="modelo">
                        <p class="modelo-nome"><?= e(t('mod2_nome')) ?></p>
                        <p><?= e(t('mod2_texto')) ?></p>
                    </div>
                </div>
                <?php // Detalhes do contrato recolhidos: quem quer ler abre; a seção fica curta para quem só compara os modelos ?>
                <details class="inclui">
                    <summary><h3><?= e(t('inclui_titulo')) ?></h3></summary>
                    <ul class="incluso">
                        <?php foreach (array_filter(array_map('trim', explode("\n", t('inclui_lista')))) as $item): ?>
                        <li><?= e($item) ?></li>
                        <?php endforeach; ?>
                    </ul>
                    <p class="regras"><?= e(t('regras_texto')) ?></p>
                </details>
            </div>
        </section>

        <?php // Quem faz o site: foto e apresentação ?>
        <section id="sobre" class="secao reveal" aria-labelledby="t-sobre">
            <h2 id="t-sobre"><?= e(t('sobre_titulo')) ?></h2>
            <div class="sobre-autor">
                <figure class="autor-foto">
                    <img src="assets/img/perfil-480.webp" srcset="assets/img/perfil-160.webp 160w, assets/img/perfil-480.webp 480w" sizes="(min-width: 720px) 260px, 70vw" alt="<?= e(($site['nome'] ?? '') . ', ' . mb_strtolower($site['cargo'] ?? '') . ' em ' . ($site['seo']['cidade'] ?? '')) ?>" width="260" height="260" loading="lazy" decoding="async">
                    <figcaption><strong class="autor-cargo"><?= e($site['nome'] ?? '') ?></strong><span class="autor-funcao"><?= e($site['cargo'] ?? '') ?></span></figcaption>
                </figure>
                <div class="sobre-texto">
                    <p class="lead" data-sobre><?= e($site['sobre'] ?? '') ?></p>
                    <ul class="sobre-promessas">
                        <?php foreach (array_filter(array_map('trim', explode('·', t('sobre_carta')))) as $promessa):
                            [$destaque, $frase] = array_pad(explode(':', $promessa, 2), -2, ''); ?>
                        <li><?php if (trim($destaque) !== ''): ?><strong><?= e(trim($destaque)) ?>:</strong><?php endif; ?><?= e(trim($frase)) ?></li>
                        <?php endforeach; ?>
                    </ul>
                    <?php // O que sobrou do manifesto: uma frase e o link do código aberto ?>
                    <p class="sobre-manifesto"><?= e(t('manifesto_promessa')) ?><?php if ($url('manifesto_url') !== '#'): ?> <a class="btn-texto" href="<?= e($url('manifesto_url')) ?>" <?= LINK_EXTERNO ?>><?= e(t('manifesto_link')) ?><span class="sr-only"> (abre em nova aba)</span> <span aria-hidden="true">↗</span></a><?php endif; ?></p>
                </div>
            </div>
        </section>

        <?php if ($faq): ?>
        <section id="faq" class="secao reveal" aria-labelledby="t-faq">
            <h2 id="t-faq"><?= e(t('sec_faq')) ?></h2>
            <div class="faq">
                <?php foreach ($faq as $f): ?>
                <details data-animar>
                    <summary><?= e($f['pergunta'] ?? '') ?></summary>
                    <div class="faq-corpo" data-corpo><p><?= e($f['resposta'] ?? '') ?></p></div>
                </details>
                <?php endforeach; ?>
            </div>
            <?php // Abre o assistente; nasce escondido e o assistente.js mostra (no celular é o único jeito de abrir) ?>
            <p class="faq-ajuda"><button type="button" class="link-assistente" data-abrir-assistente aria-controls="chat-painel" aria-expanded="false" hidden><?= e(t('chat_link_faq')) ?></button></p>
        </section>
        <?php endif; ?>

        <section id="contato" class="secao contato reveal" aria-labelledby="t-contato">
            <?php // Duas colunas em telas largas: à esquerda, quem responde e o WhatsApp; à direita, o formulário ?>
            <div class="contato-lado">
            <h2 id="t-contato"><?= e(t('contato_titulo')) ?></h2>
            <p class="lead"><?= e(t('contato_texto')) ?></p>
            <p class="selo"><?= e(t('selo')) ?></p>
            <?php // Quem responde: uma pessoa de verdade, com prazo ?>
            <div class="quem-responde">
                <div>
                    <p class="quem-titulo"><?= e(t('contato_quem_titulo')) ?></p>
                    <p><?= e(t('contato_quem_texto')) ?></p>
                </div>
            </div>

            <?php if ($aviso): ?>
                <p class="aviso aviso-<?= e($aviso[0]) ?>" id="aviso-contato" role="<?= $aviso[0] === 'sucesso' ? 'status' : 'alert' ?>"><?php if ($aviso[0] === 'sucesso'): ?><span class="aviso-icone" aria-hidden="true">✓</span> <?php endif; ?><?= e($aviso[1]) ?></p>
            <?php endif; ?>

            <p class="botoes contato-wa"><a href="<?= e($wa) ?>" <?= LINK_EXTERNO ?> class="btn btn-sol" data-evento="whatsapp_contato"><?= e(t('contato_wa_botao')) ?></a></p>
            <?php if (!empty($site['email'])): ?>
            <p class="contato-email"><a href="mailto:<?= e($site['email']) ?>" class="btn-texto" data-evento="email_contato"><?= e(t('btn_email')) ?></a></p>
            <?php endif; ?>
            </div>
            <div class="contato-form-col">
            <p class="contato-form-intro"><?= e(t('contato_form_intro')) ?></p>
            <p class="canal" aria-hidden="true"><span class="canal-luz"></span><?= e(t('contato_canal')) ?></p>
            <form class="form-contato" method="post" action="contato" data-evento="formulario_envio" data-enviando="<?= e(t('btn_enviando')) ?>"<?= $aviso ? ' aria-describedby="aviso-contato"' : '' ?>>
                <input type="hidden" name="csrf" value="<?= e(token_formulario()) ?>">
                <input type="hidden" name="t" value="<?= time() ?>">
                <div class="campo-mel" aria-hidden="true">
                    <label>Deixe em branco <input type="text" name="confirma_humano" tabindex="-1" autocomplete="off"></label>
                </div>
                <div class="campo">
                    <label for="f-nome"><?= e(t('form_nome')) ?></label>
                    <input type="text" id="f-nome" name="nome" maxlength="100" required autocomplete="name" autocapitalize="words" enterkeyhint="next">
                </div>
                <div class="campo">
                    <label for="f-contato"><?= e(t('form_contato')) ?></label>
                    <input type="text" id="f-contato" name="contato" maxlength="120" required pattern=".*(\S+@\S+\.\S+|(\D*\d){10,}).*" title="<?= e(t('form_contato_ajuda')) ?>" autocomplete="on" autocapitalize="off" spellcheck="false" enterkeyhint="next" placeholder="<?= e(t('form_contato_exemplo')) ?>">
                </div>
                <div class="campo">
                    <label for="f-ramo"><?= e(t('form_ramo')) ?></label>
                    <input type="text" id="f-ramo" name="ramo" maxlength="80" autocomplete="off" enterkeyhint="next" placeholder="<?= e(t('form_ramo_exemplo')) ?>">
                </div>
                <fieldset class="campo campo-opcoes">
                    <legend><?= e(t('form_tem_site')) ?></legend>
                    <label><input type="radio" name="tem_site" value="sim"> <?= e(t('form_sim')) ?></label>
                    <label><input type="radio" name="tem_site" value="nao"> <?= e(t('form_nao')) ?></label>
                </fieldset>
                <div class="campo">
                    <label for="f-mensagem"><?= e(t('form_mensagem')) ?></label>
                    <textarea id="f-mensagem" name="mensagem" rows="4" maxlength="1000" required></textarea>
                </div>
                <button type="submit" class="btn btn-sol"><?= e(t('btn_enviar')) ?></button>
            </form>
            <p class="privacidade-form"><?= e(t('form_privacidade')) ?> <a href="politica-de-privacidade"><?= e(t('form_link_politica')) ?></a>.</p>
            </div>
        </section>
    </main>
<?php include __DIR__ . '/includes/rodape.php'; ?>
