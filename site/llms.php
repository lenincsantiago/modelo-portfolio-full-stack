<?php
declare(strict_types=1);
// Resumo do site para robôs de IA. Servido em /llms.txt pela regra do .htaccess.
// Montado com os mesmos dados do painel, como o sitemap: muda sozinho quando um serviço muda.
require __DIR__ . '/includes/dados.php';

$site = carregar_dados();
$base = url_base();
$linha = static fn(string $texto): string => trim((string) preg_replace('/\s+/u', ' ', $texto));

// WhatsApp no formato +55 00 00000-0000
$numero = preg_replace('/\D/', '', (string) ($site['whatsapp'] ?? ''));
$whatsapp = strlen($numero) >= 12
    ? '+' . substr($numero, 0, 2) . ' ' . substr($numero, 2, 2) . ' ' . substr($numero, 4, -4) . '-' . substr($numero, -4)
    : '';
$cargo = t('seo_cargo') !== '' ? t('seo_cargo') : (string) ($site['cargo'] ?? '');
$cargo = $cargo !== '' ? mb_strtoupper(mb_substr($cargo, 0, 1)) . mb_strtolower(mb_substr($cargo, 1)) : '';
$contatos = array_filter([$whatsapp !== '' ? 'WhatsApp ' . $whatsapp : '', (string) ($site['email'] ?? '')]);

header('Content-Type: text/plain; charset=UTF-8');
header('X-Content-Type-Options: nosniff');

echo '# ' . $linha((string) ($site['marca'] ?? $site['nome'] ?? '')) . "\n\n";
echo '> ' . $linha((string) ($site['seo']['descricao'] ?? '')) . "\n\n";
echo ($cargo !== '' ? $cargo . ': ' : '') . $linha((string) ($site['nome'] ?? '')) . '.'
    . ($contatos ? ' Contato: ' . implode(', ', $contatos) . '.' : '') . "\n\n";

echo "## Serviços\n";
foreach ((array) ($site['servicos'] ?? []) as $s) {
    if (is_array($s) && !empty($s['slug']) && is_string($s['slug'])) {
        echo '- [' . $linha((string) ($s['titulo'] ?? '')) . '](' . $base . url_servico($s['slug']) . ")\n";
    }
}

echo "\n## Frentes de trabalho\n";
echo '- Sites para pequenos negócios: ' . $linha(t('web_texto')) . ' (' . $base . "#camada-web)\n";
echo '- Sistemas sob medida: ' . $linha(t('soft_texto')) . ' (' . $base . url_servico('software-sob-medida') . ")\n";
echo '- Jogos 3D: ' . $linha(t('games_texto')) . ' (' . $base . url_servico('jogos-3d') . ")\n";

echo "\n## Projetos em destaque\n";
foreach (array_slice(array_values(array_filter((array) ($site['projetos'] ?? []), 'is_array')), 0, 5) as $p) {
    $urlP = validar_url($p['url'] ?? '');
    if ($urlP !== null && $urlP !== '#') echo '- [' . $linha((string) ($p['nome'] ?? '')) . '](' . $urlP . ')' . (!empty($p['tipo']) ? ': ' . $linha((string) $p['tipo']) : '') . "\n";
}
echo '- Sistema Exemplo: ' . $linha(t('proj_leads_desc')) . "\n";
$urlJogo = validar_url(t('games_url'));
if ($urlJogo !== null && $urlJogo !== '#') {
    echo '- [Jogo Exemplo](' . $urlJogo . '): ' . $linha(t('proj_astro_desc')) . "\n";
}

echo "\n## Privacidade\n";
echo '- ' . $linha(t('llms_privacidade')) . "\n";

echo "\n## Mais\n";
// Projetos só entram quando existem (sem eles a página fica com noindex)
if (count(array_filter((array) ($site['projetos'] ?? []), 'is_array')) > 1) {
    echo '- [Projetos](' . $base . "projetos)\n";
}
echo '- [Política de privacidade](' . $base . "politica-de-privacidade)\n";
