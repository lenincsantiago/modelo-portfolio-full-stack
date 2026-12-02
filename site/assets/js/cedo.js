// Roda no <head>, antes de a página aparecer: marca que há JavaScript.
// Assim o que depende do JavaScript (bolinhas e botão de pausa do celular, menu) já nasce no lugar certo,
// sem esperar o main.js, que carrega depois. Não pode ser inline: a política de segurança só aceita scripts do próprio site.
document.documentElement.classList.add('js');
// Sequência de boot: só na primeira visita, só na página inicial e nunca com "menos movimento" ou animações pausadas.
// O CSS esconde sozinho em 1,6 s (mesmo se o cyber.js falhar); qualquer tecla ou toque pula.
(function () { try {
    var r = document.documentElement;
    if (/\/(index\.php)?$/.test(location.pathname)) {
        if (!localStorage.getItem('boot') && localStorage.getItem('animacoes') !== 'pausadas'
            && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            r.classList.add('boot'); // o cyber.js grava que o boot foi visto (só se a página tiver boot)
        }
    }
} catch (e) { /* armazenamento bloqueado: sem boot */ } })();
