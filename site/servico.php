<?php
declare(strict_types=1);
require __DIR__ . '/includes/dados.php';

$site = carregar_dados();
$servicos = array_values(array_filter((array) ($site['servicos'] ?? []), 'is_array'));
$slug = get_txt('s', 80);
$frases = [];

$atual = null;
foreach ($servicos as $s) {
    if ($slug !== '' && ($s['slug'] ?? '') === $slug) {
        $atual = $s;
        break;
    }
}
if (!$atual) {
    http_response_code(404);
} else {
    // Endereço antigo (ou pasta errada) vai com 301 para o endereço certo, para não quebrar links já publicados
    $certo = url_servico((string) $atual['slug']);
    if (!str_ends_with(rtrim((string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH), '/'), '/' . $certo)) {
        // Mantém o resto do endereço (marcações de campanha como utm_source); o "s" já virou o caminho
        parse_str((string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_QUERY), $extras);
        unset($extras['s']);
        header('Location: ' . (parse_url(url_base(), PHP_URL_PATH) ?: '/') . $certo . ($extras ? '?' . http_build_query($extras) : ''), true, 301);
        exit;
    }
}
$ehSub = $atual && eh_subpagina((string) $atual['slug']);
$pai = null;
foreach ($servicos as $s) {
    if (($s['slug'] ?? '') === SERVICO_PAI) $pai = $s;
}
// Aberta como /servicos/nome: os links e arquivos da página partem da raiz do site
$baseRaiz = true;

$grafo = [];
$migalhas = [];
if ($atual) {
    $tituloServico = (string) ($atual['titulo'] ?? '');
    $titulo = $tituloServico . ' | Sua Marca';
    // Descrição própria para o Google (campo do painel); sem ela, usa a descrição curta do cartão
    $descricaoSeo = trim((string) ($atual['seo'] ?? ''));
    $descricao = $descricaoSeo !== ''
        ? descricao_meta($descricaoSeo)
        : descricao_meta((string) ($atual['texto'] ?? '') ?: (string) ($site['seo']['descricao'] ?? ''), t('serv_descricao_extra'));
    $canonico = url_servico((string) $atual['slug']);
    $grafo[] = [
        '@type'       => 'Service',
        'name'        => $tituloServico,
        'description' => (string) ($atual['texto'] ?? ''),
        'serviceType' => $tituloServico,
        'url'         => url_base() . $canonico,
        'provider'    => ['@id' => url_base() . '#negocio'],
        'areaServed'  => array_values(array_filter([
            trim((string) ($site['seo']['cidade'] ?? '')) !== '' ? ['@type' => 'City', 'name' => (string) $site['seo']['cidade']] : null,
            ['@type' => 'Country', 'name' => 'Brasil'],
        ])),
    ];
    $migalhas = [[t('menu_servicos'), '#camadas'], [$tituloServico, $canonico]];
    if ($ehSub && $pai) array_splice($migalhas, 1, 0, [[(string) $pai['titulo'], url_servico(SERVICO_PAI)]]);
    $waMensagem = t('wa_servico', ['servico' => $tituloServico]);
} else {
    $titulo = t('serv_404_titulo') . ' | Sua Marca';
    $descricao = descricao_meta((string) ($site['seo']['descricao'] ?? ''), t('serv_descricao_extra'));
}
$indexar = (bool) $atual;
$pagina = 'servico';
include __DIR__ . '/includes/cabecalho.php';
?>
    <main class="pagina" id="conteudo" tabindex="-1">
        <?php if ($atual): ?>
        <nav class="migalhas" aria-label="Você está em">
            <a href="./"><?= e(t('menu_inicio')) ?></a> <span aria-hidden="true">/</span>
            <a href="./#camadas"><?= e(t('menu_servicos')) ?></a> <span aria-hidden="true">/</span>
            <?php if ($ehSub && $pai): ?>
            <a href="<?= e(url_servico(SERVICO_PAI)) ?>"><?= e($pai['titulo']) ?></a> <span aria-hidden="true">/</span>
            <?php endif; ?>
            <span aria-current="page"><?= e($tituloServico) ?></span>
        </nav>
        <?php // A cor e o rótulo da frente, iguais aos das camadas da página inicial
        $frente = ['jogos-3d' => 'jogos', 'software-sob-medida' => 'sistemas'][$atual['slug'] ?? ''] ?? 'sites'; ?>
        <article class="pagina-topo frente-<?= e($frente) ?>">
            <p class="pagina-rot" aria-hidden="true">// <?= e($frente) ?></p>
            <h1><?= e($tituloServico) ?></h1>
            <p class="lead"><?= e($atual['texto'] ?? '') ?></p>
            <div class="botoes">
                <a href="<?= e($wa) ?>" <?= LINK_EXTERNO ?> class="btn btn-sol" data-evento="whatsapp_servico"><?= e(t('serv_orcamento')) ?></a>
                <a href="./#contato" class="btn btn-linha"><?= e(t('serv_contato')) ?></a>
            </div>
        </article>

        <section class="secao detalhe-pagina" aria-label="<?= e('Detalhes: ' . $tituloServico) ?>">
            <?php if (!empty($atual['para_quem'])): ?>
            <h2><?= e(t('serv_para_quem')) ?></h2>
            <p><?= e($atual['para_quem']) ?></p>
            <?php endif; ?>
            <?php $incluso = array_filter(array_map('trim', explode("\n", (string) ($atual['incluso'] ?? '')))); ?>
            <?php if ($incluso): ?>
            <h2><?= e(t('serv_incluso')) ?></h2>
            <ul class="incluso">
                <?php foreach ($incluso as $item): ?>
                <li><?= e($item) ?></li>
                <?php endforeach; ?>
            </ul>
            <?php endif; ?>
            <?php if (!empty($atual['resultado'])): ?>
            <p class="resultado"><strong><?= e(t('serv_resultado')) ?>:</strong> <?= e($atual['resultado']) ?></p>
            <?php endif; ?>
            <?php // Prova: um projeto de verdade da mesma frente (jogo, sistema ou o primeiro site do painel)
            $prova = null;
            if ($frente === 'jogos') {
                $prova = ['nome' => t('proj_astro_nome'), 'texto' => t('proj_astro_desc'), 'url' => validar_url(t('games_url')), 'imagem' => 'assets/img/projetos/jogo-exemplo.webp', 'botao' => t('games_jogar')];
            } elseif ($frente === 'sistemas') {
                $prova = ['nome' => t('proj_leads_nome') . ' (' . t('serv_em_desenvolvimento') . ')', 'texto' => t('proj_leads_desc'), 'url' => null, 'imagem' => 'assets/img/projetos/sistema-exemplo.webp', 'botao' => ''];
            } else {
                $primeiro = array_values(array_filter((array) ($site['projetos'] ?? []), 'is_array'))[0] ?? null;
                if ($primeiro) $prova = ['nome' => (string) ($primeiro['nome'] ?? ''), 'texto' => (string) ($primeiro['descricao'] ?? ''), 'url' => validar_url((string) ($primeiro['url'] ?? '')), 'imagem' => (string) ($primeiro['imagem'] ?? ''), 'botao' => t('btn_ver_site')];
            }
            if ($prova && $prova['nome'] !== ''): ?>
            <h2><?= e(t('serv_prova')) ?></h2>
            <div class="serv-prova">
                <?php if ($prova['imagem'] !== ''): ?><img src="<?= e($prova['imagem']) ?>" alt="<?= e(t('proj_alt', ['nome' => $prova['nome']])) ?>" width="1200" height="800" loading="lazy" decoding="async"><?php endif; ?>
                <div>
                    <h3><?= e($prova['nome']) ?></h3>
                    <p><?= e($prova['texto']) ?></p>
                    <?php if ($prova['url'] && $prova['botao'] !== ''): ?><a class="btn-texto" href="<?= e($prova['url']) ?>" <?= LINK_EXTERNO ?>><?= e($prova['botao']) ?><span class="sr-only"> (abre em nova aba)</span> <span aria-hidden="true">↗</span></a><?php endif; ?>
                </div>
            </div>
            <?php endif; ?>
            <?php // Os mesmos 4 passos da página inicial (painel); jogos e sistemas avisam que valor e prazo são caso a caso
            $passos = array_values(array_filter((array) ($site['processo'] ?? []), 'is_array'));
            if ($passos): ?>
            <h2><?= e(t('sec_processo')) ?></h2>
            <ol class="etapas">
                <?php foreach ($passos as $i => $etapa): ?>
                <li class="etapa">
                    <span class="etapa-num" aria-hidden="true"><?= str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT) ?></span>
                    <h3><?= e($etapa['titulo'] ?? '') ?></h3>
                    <p><?= e($etapa['texto'] ?? '') ?></p>
                </li>
                <?php endforeach; ?>
            </ol>
            <?php if ($frente !== 'sites'): ?><p class="outras-frentes"><?= e(t('serv_caso_a_caso')) ?></p><?php endif; ?>
            <?php endif; ?>
            <div class="botoes">
                <a href="<?= e($wa) ?>" <?= LINK_EXTERNO ?> class="btn btn-sol" data-evento="whatsapp_servico"><?= e(t('serv_orcamento')) ?></a>
            </div>
        </section>

        <?php // Em "Sites e landing pages" e nas subpáginas dela: as outras partes de todo site
        $partes = array_filter($servicos, fn($s) => !empty($s['slug']) && eh_subpagina((string) $s['slug']) && $s['slug'] !== $slug);
        if ($partes && ($ehSub || $slug === SERVICO_PAI)): ?>
        <section class="secao" aria-labelledby="t-partes">
            <h2 id="t-partes"><?= e(t('serv_partes_titulo')) ?></h2>
            <ul class="links-servicos">
                <?php foreach ($partes as $s): ?>
                <li><a href="<?= e(url_servico((string) $s['slug'])) ?>"><?= e($s['titulo'] ?? '') ?> <span aria-hidden="true">→</span></a></li>
                <?php endforeach; ?>
            </ul>
        </section>
        <?php endif; ?>

        <section class="secao" aria-labelledby="t-outros">
            <h2 id="t-outros"><?= e(t('serv_outros')) ?></h2>
            <ul class="links-servicos">
                <?php foreach ($servicos as $s): if (($s['slug'] ?? '') === $slug || empty($s['slug']) || eh_subpagina((string) $s['slug'])) continue; ?>
                <li><a href="<?= e(url_servico((string) $s['slug'])) ?>"><?= e($s['titulo'] ?? '') ?> <span aria-hidden="true">→</span></a></li>
                <?php endforeach; ?>
            </ul>
            <p class="voltar"><a href="./#camadas">← <?= e(t('serv_voltar')) ?></a></p>
        </section>
        <?php else: ?>
        <section class="pagina-topo" aria-labelledby="titulo-404">
            <h1 id="titulo-404"><?= e(t('serv_404_titulo')) ?></h1>
            <p class="lead"><?= e(t('serv_404_texto')) ?></p>
            <?php if ($servicos): ?>
            <ul class="links-servicos">
                <?php foreach ($servicos as $s): if (empty($s['slug']) || eh_subpagina((string) $s['slug'])) continue; ?>
                <li><a href="<?= e(url_servico((string) $s['slug'])) ?>"><?= e($s['titulo'] ?? '') ?> <span aria-hidden="true">→</span></a></li>
                <?php endforeach; ?>
            </ul>
            <?php endif; ?>
            <p class="voltar"><a href="./">← <?= e(t('voltar_inicio')) ?></a></p>
        </section>
        <?php endif; ?>
    </main>
<?php include __DIR__ . '/includes/rodape.php'; ?>
