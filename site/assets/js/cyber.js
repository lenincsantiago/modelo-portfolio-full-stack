/* v2 "Luz de poste": boot, glitch, filtro de projetos,
   rolagem com GSAP e easter eggs.
   Tudo o que se mexe respeita "menos movimento" e o botão "Pausar animações" (classe animacoes-pausadas).
   O GSAP fica em assets/vendor/ (versão fixa) e só é baixado quando vai ser usado. */
(function () {
    'use strict';
    const raiz = document.documentElement;
    const base = (document.currentScript && document.currentScript.src) || location.href;
    const vendor = (arq) => new URL('../vendor/' + arq, base).href;
    const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const parado = () => reduzido || raiz.classList.contains('animacoes-pausadas') || document.hidden;

    /* ---------- Boot: pula com qualquer tecla ou toque; some sozinho em 1,6 s ---------- */
    if (raiz.classList.contains('boot') && !document.body.hasAttribute('data-boot')) raiz.classList.remove('boot');
    if (raiz.classList.contains('boot')) {
        try { localStorage.setItem('boot', '1'); } catch (e) { /* armazenamento bloqueado */ }
        const sair = () => {
            raiz.classList.add('boot-saindo');
            ['keydown', 'pointerdown'].forEach(t => removeEventListener(t, sair, true));
        };
        ['keydown', 'pointerdown'].forEach(t => addEventListener(t, sair, true));
        setTimeout(sair, 700);
    }

    /* ---------- Glitch do título (3 pulsos; o CSS decide se pode) ---------- */
    const h1 = document.querySelector('.hero-texto h1');
    const glitch = () => { if (!h1) return; h1.classList.remove('glitch'); void h1.offsetWidth; h1.classList.add('glitch'); };
    // O título só "liga com glitch" logo depois do boot (1ª visita); nas outras visitas fica parado
    if (raiz.classList.contains('boot')) setTimeout(glitch, 750);

    /* ---------- Título: o final se reveza a cada 4 s (parado com "menos movimento" ou animações pausadas) ---------- */
    const troca = document.querySelector('.hero-texto .troca');
    if (troca && !reduzido) {
        // Todos os finais ficam empilhados no mesmo lugar: a altura é a do maior e a página não pula
        troca.dataset.finais.split('·').forEach(f => troca.appendChild(document.createElement('span')).textContent = f);
        let atual = 0;
        setInterval(() => {
            // O botão de pausa ao lado do iPhone também segura o título
            if (parado() || document.querySelector('.ce-pausa[aria-pressed="true"]')) return;
            troca.children[atual].className = '';
            atual = (atual + 1) % troca.children.length;
            troca.children[atual].className = 'ativo entra';
        }, 4000);
    }

    /* ---------- Projetos: filtro por frente e brilho que segue o mouse ---------- */
    const filtro = document.querySelector('[data-filtro]');
    if (filtro) {
        const cards = [...document.querySelectorAll('.projeto[data-categoria]')];
        // Só mostra o filtro quando há mais de uma frente com projetos
        const temCat = new Set(cards.map(c => c.dataset.categoria));
        const algumaComVarios = [...temCat].some(cat => cards.filter(c => c.dataset.categoria === cat).length > 1);
        if (temCat.size > 1 && algumaComVarios) filtro.hidden = false; // com 1 projeto por frente, filtrar não ajuda
        filtro.querySelectorAll('button[data-cat]').forEach(b => { if (b.dataset.cat !== 'todos' && !temCat.has(b.dataset.cat)) b.hidden = true; });
        filtro.addEventListener('click', (e) => {
            const b = e.target.closest('button[data-cat]');
            if (!b) return;
            filtro.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
            cards.forEach(c => { c.hidden = b.dataset.cat !== 'todos' && c.dataset.categoria !== b.dataset.cat; });
        });
        if (matchMedia('(hover: hover)').matches) {
            cards.forEach(c => c.addEventListener('pointermove', (e) => {
                const r = c.getBoundingClientRect();
                c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
                c.style.setProperty('--my', (e.clientY - r.top) + 'px');
            }));
        }
    }

    /* ---------- GSAP: a rolagem como narrativa (só computador e com movimento liberado) ----------
       As camadas já se empilham sozinhas (position: sticky no CSS). O GSAP só afunda a camada de baixo
       enquanto a próxima passa por cima, faz o celular do topo subir mais devagar e conta os números do painel. */
    const carregarScript = (src) => new Promise((ok, erro) => {
        const s = document.createElement('script');
        s.src = src; s.onload = ok; s.onerror = erro;
        document.head.appendChild(s);
    });
    if (!reduzido && matchMedia('(min-width: 1024px)').matches && document.querySelector('.camada, [data-painel]')) {
        addEventListener('load', () => {
            carregarScript(vendor('gsap.min.js'))
                .then(() => carregarScript(vendor('ScrollTrigger.min.js')))
                .then(narrativa)
                .catch(() => {});
        });
    }
    function narrativa() {
        const { gsap, ScrollTrigger } = window;
        if (!gsap || !ScrollTrigger) return;
        gsap.registerPlugin(ScrollTrigger);
        const camadas = gsap.utils.toArray('.camada');
        // Posição real da camada na página, sem o "preso no topo" (sticky) e sem o encolhimento da animação.
        // Medir a própria camada sticky depois de redimensionar a janela dava a posição grudada no topo,
        // e a animação começava no lugar errado (camada encolhida e escura até recarregar).
        const topoReal = (el) => {
            const pos = el.style.position;
            const tr = el.style.transform;
            el.style.position = 'relative';
            el.style.transform = 'none';
            const y = el.getBoundingClientRect().top + scrollY;
            el.style.position = pos;
            el.style.transform = tr;
            return y;
        };
        camadas.forEach((c, i) => {
            const prox = camadas[i + 1];
            if (!prox) return;
            // Valores de partida explícitos: sem eles o GSAP lê o filtro "none" como brilho zero e a camada fica preta
            // Escurece com a camada preta do CSS (.camada::after, opacidade em --sombra): mais leve que filter
            gsap.fromTo(c, { scale: 1, '--sombra': 0 }, {
                scale: 0.92, '--sombra': 0.45, ease: 'none', immediateRender: false,
                scrollTrigger: { start: () => topoReal(prox) - innerHeight * 0.75, end: () => topoReal(prox), scrub: true, invalidateOnRefresh: true } // só escurece quando a próxima camada já cobre um quarto da tela,
            });
        });
        const celular = document.querySelector('.celular-exemplo');
        // Partida explícita: sem ela o GSAP lê o meio da animação de entrada (34 px abaixo, menor) e o celular fica preso ali
        if (celular) gsap.fromTo(celular, { y: 0, yPercent: 0, scale: 1 }, { yPercent: -12,ease: 'none', scrollTrigger: { trigger: '#inicio', start: 'top top', end: 'bottom top', scrub: true } });
        const painel = document.querySelector('[data-painel]');
        if (painel) {
            gsap.from(painel.querySelectorAll('.painel-barras span'), {
                scaleY: 0, duration: 0.8, stagger: 0.06, ease: 'power3.out', immediateRender: false,
                scrollTrigger: { trigger: painel, start: 'top 75%', once: true },
            });
            painel.querySelectorAll('[data-conta]').forEach(el => {
                const fim = Number(el.dataset.conta);
                const o = { n: 0 };
                gsap.to(o, {
                    n: fim, duration: 1.2, ease: 'power2.out',
                    onUpdate: () => { el.textContent = String(Math.round(o.n)); },
                    scrollTrigger: { trigger: painel, start: 'top 75%', once: true },
                });
            });
        }
        // Botão "Pausar animações": desliga as animações presas à rolagem e devolve tudo ao estado normal
        const aplicarPausa = () => {
            const pausa = raiz.classList.contains('animacoes-pausadas');
            gsap.globalTimeline.paused(pausa);
            ScrollTrigger.getAll().forEach(st => (pausa ? st.disable(false) : st.enable()));
            // Direto no elemento: um gsap.set não roda com a linha do tempo pausada
            if (pausa) document.querySelectorAll('.camada, .celular-exemplo').forEach(el => { el.style.removeProperty('transform'); el.style.removeProperty('--sombra'); el.style.removeProperty('translate'); el.style.removeProperty('scale'); });
        };
        new MutationObserver(aplicarPausa).observe(raiz, { attributes: true, attributeFilter: ['class'] });
        aplicarPausa(); // entrou com as animações pausadas (escolha de outra visita): fica parado, e volta ao retomar
    }

    /* ---------- Easter eggs: matrix, hack e código Konami ---------- */
    const chuva = () => {
        if (parado()) return;
        const c = document.createElement('canvas');
        c.className = 'chuva';
        c.setAttribute('aria-hidden', 'true');
        c.width = innerWidth; c.height = innerHeight;
        document.body.appendChild(c);
        const g = c.getContext('2d');
        const tam = 16, colunas = Math.ceil(c.width / tam), y = Array(colunas).fill(0).map(() => Math.random() * -40);
        const letras = 'アイウエオカキクケコ01SITESYS<>/{}';
        const fim = performance.now() + 6000;
        const passo = (agora) => {
            g.fillStyle = 'rgba(24,25,30,.18)';
            g.fillRect(0, 0, c.width, c.height);
            g.fillStyle = '#ff7a1a';
            g.font = '600 ' + tam + 'px monospace';
            y.forEach((v, i) => {
                g.fillText(letras[(Math.random() * letras.length) | 0], i * tam, v * tam);
                y[i] = v * tam > c.height && Math.random() > 0.975 ? 0 : v + 1;
            });
            if (agora < fim) setTimeout(() => requestAnimationFrame(passo), 50);
            else c.remove();
        };
        requestAnimationFrame(passo);
    };
    document.addEventListener('cyber-ovo', (e) => {
        if (e.detail === 'matrix') chuva();
        if (e.detail === 'hack') glitch();
    });
    if (window.TerminalLogica) {
        const k = window.TerminalLogica.konami();
        addEventListener('keydown', (e) => {
            if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
            if (k(e.key)) { chuva(); glitch(); }
        });
    }
})();
