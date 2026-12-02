(function () {
    'use strict';

    const raiz = document.documentElement;
    raiz.classList.add('js');
    const semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Rola até uma seção. As camadas (.camada) ficam presas na tela (sticky) e informam a posição atual, não a do
    // documento: por isso a medida é feita com ela solta por um instante. Usado pelos links da página e pelo terminal.
    const rolarAte = (el) => {
        if (!el.classList.contains('camada')) { el.scrollIntoView({ behavior: semMovimento || raiz.classList.contains('animacoes-pausadas') ? 'auto' : 'smooth', block: 'start' }); return; }
        // Mede sem o "preso no topo" e sem o encolhimento da animação (GSAP), senão o título fica cortado
        const antes = el.style.position;
        const transformAntes = el.style.transform;
        el.style.position = 'relative';
        el.style.transform = 'none';
        const y = el.getBoundingClientRect().top + scrollY;
        el.style.position = antes;
        el.style.transform = transformAntes;
        scrollTo({ top: y, behavior: semMovimento || raiz.classList.contains('animacoes-pausadas') ? 'auto' : 'smooth' });
    };
    window.SiteRolar = rolarAte; // o assistente (assistente.js) usa o mesmo jeito de chegar nas camadas
    // Visitante que pausou as animações pelo botão do rodapé (movimento.js) em uma visita anterior.
    // A classe é aplicada aqui também, porque este arquivo roda antes e assim nada chega a se mexer.
    let pausouAntes = false;
    try { pausouAntes = !semMovimento && localStorage.getItem('animacoes') === 'pausadas'; } catch (e) { /* armazenamento bloqueado */ }
    raiz.classList.toggle('animacoes-pausadas', pausouAntes);
    const pausadas = () => raiz.classList.contains('animacoes-pausadas');
    const temObservador = 'IntersectionObserver' in window;
    // Timers e observadores criados aqui, para serem limpos quando a página for descartada
    const timers = new Set();
    const esperar = (fn, ms) => {
        const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
        timers.add(id);
        return id;
    };
    // Cancela um timer criado por esperar() e tira da lista (senão a lista cresce a cada pausa do carrossel)
    const cancelar = (id) => { clearTimeout(id); timers.delete(id); };
    window.addEventListener('pagehide', () => { timers.forEach(clearTimeout); timers.clear(); });

    // No iPhone, :active só funciona no toque se houver um ouvinte de toque na página
    document.addEventListener('touchstart', () => {}, { passive: true });

    // Abas ocultas: pausa tudo o que é contínuo
    document.addEventListener('visibilitychange', () => {
        raiz.classList.toggle('aba-oculta', document.hidden);
    });

    /* ---------- Rolagem: um único ouvinte, com requestAnimationFrame ---------- */
    const aoRolar = [];
    let rolagemPendente = false;
    const processarRolagem = () => {
        rolagemPendente = false;
        const y = window.scrollY;
        aoRolar.forEach(fn => fn(y));
    };
    window.addEventListener('scroll', () => {
        if (!rolagemPendente) {
            rolagemPendente = true;
            requestAnimationFrame(processarRolagem);
        }
    }, { passive: true });

    // Cabeçalho ganha sombra depois de rolar
    const barra = document.querySelector('.barra');
    if (barra) aoRolar.push(y => barra.classList.toggle('rolou', y > 20));

    // Barra de progresso: o CSS cuida dela onde há suporte a animation-timeline; aqui fica o plano B
    const progresso = document.querySelector('.progresso span');
    const progressoPorCss = window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()');
    if (progresso && !progressoPorCss && !semMovimento) {
        aoRolar.push(y => {
            const total = raiz.scrollHeight - window.innerHeight;
            progresso.style.transform = 'scaleX(' + (total > 0 ? Math.min(1, y / total) : 0).toFixed(4) + ')';
        });
    }

    /* ---------- Menu do celular ---------- */
    const hamb = document.getElementById('hamb');
    const nav = document.getElementById('nav');
    if (hamb && nav) {
        const rotuloAbrir = hamb.getAttribute('aria-label') || 'Abrir menu';
        const definir = (aberto) => {
            nav.classList.toggle('aberto', aberto);
            hamb.classList.toggle('ativo', aberto);
            hamb.setAttribute('aria-expanded', String(aberto));
            hamb.setAttribute('aria-label', aberto ? 'Fechar menu' : rotuloAbrir);
        };
        hamb.addEventListener('click', (e) => {
            e.preventDefault();
            definir(!nav.classList.contains('aberto'));
            // O menu vem antes do botão no HTML: ao abrir, o foco vai para o primeiro link
            if (nav.classList.contains('aberto')) nav.querySelector('a')?.focus();
        });
        hamb.addEventListener('keydown', (e) => {
            if (e.key === ' ') {
                e.preventDefault();
                definir(!nav.classList.contains('aberto'));
                if (nav.classList.contains('aberto')) nav.querySelector('a')?.focus();
            }
        });
        nav.addEventListener('click', (e) => { if (e.target.closest('a')) definir(false); });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && nav.classList.contains('aberto')) { definir(false); hamb.focus(); }
        });
        document.addEventListener('click', (e) => {
            if (nav.classList.contains('aberto') && !e.target.closest('.barra')) definir(false);
        });
        // Tab saiu do menu (para o conteúdo): fecha, senão o menu aberto fica por cima da página
        document.querySelector('.barra')?.addEventListener('focusout', (e) => {
            if (nav.classList.contains('aberto') && e.relatedTarget && !e.relatedTarget.closest('.barra')) definir(false);
        });
    }

    /* ---------- Botão "voltar ao topo" e WhatsApp flutuante ---------- */
    const topoBtn = document.getElementById('topo-btn');
    if (topoBtn) {
        topoBtn.hidden = false;
        aoRolar.push(y => {
            const mostrar = y > 600;
            topoBtn.classList.toggle('mostrar', mostrar);
            topoBtn.tabIndex = mostrar ? 0 : -1;
        });
        topoBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: semMovimento ? 'auto' : 'smooth' });
            const alvo = document.getElementById('conteudo');
            if (alvo) alvo.focus({ preventScroll: true });
        });
    }

    // WhatsApp flutuante e botão de dúvidas: entram depois de rolar um pouco, para não cobrir os botões
    // e o texto da primeira tela (que já tem o seu próprio botão de contato). O WhatsApp sai quando
    // o formulário de contato ou o rodapé estão na tela.
    // Política de privacidade: botões à vista desde o topo, sem esperar rolar (mas saem no rodapé, como nas outras páginas)
    const flutuantesSempre = raiz.dataset.flutuantes === 'sempre';
    if (!flutuantesSempre) raiz.classList.add('flutuantes-espera');
    const waFlutuante = document.getElementById('wa-flutuante');
    if (waFlutuante) {
        let liberado = false;
        let perto = false;
        let chamou = false;
        const atualizar = () => {
            const visivel = liberado && !perto;
            waFlutuante.classList.toggle('espera', !visivel);
            waFlutuante.tabIndex = visivel ? 0 : -1;
            if (visivel && !chamou && !semMovimento) {
                chamou = true;
                waFlutuante.classList.add('chama');
                esperar(() => waFlutuante.classList.remove('chama'), 1000);
            }
        };
        // Página curta, que quase não rola: os botões ficam sempre à vista
        const curta = document.documentElement.scrollHeight - window.innerHeight < 400;
        const liberar = (sim) => {
            if (sim === liberado) return;
            liberado = sim;
            raiz.classList.toggle('flutuantes-espera', !sim);
            atualizar();
        };
        waFlutuante.classList.add('espera');
        // Voltando ao topo, eles saem de novo e deixam a primeira tela livre
        aoRolar.push(y => liberar(curta || flutuantesSempre || y > 320));
        liberar(curta || flutuantesSempre);
        if (temObservador) {
            const alvos = document.querySelectorAll('#contato, .rodape');
            const naTela = new Set();
            const obs = new IntersectionObserver((entradas) => {
                entradas.forEach(en => { if (en.isIntersecting) naTela.add(en.target); else naTela.delete(en.target); });
                perto = naTela.size > 0;
                // Na seção de contato só o WhatsApp sai (ela já tem os seus botões); no rodapé saem o assistente e o topo também
                raiz.classList.toggle('perto-rodape', [...naTela].some(a => a.classList.contains('rodape')));
                raiz.classList.toggle('perto-contato', [...naTela].some(a => a.id === 'contato'));
                atualizar();
            }, { threshold: 0.15 });
            alvos.forEach(a => obs.observe(a));
        }
    }

    /* ---------- Contagem anônima de cliques (elementos com data-evento) ---------- */
    const enviarEvento = (nome) => {
        const dados = new FormData();
        dados.append('evento', nome);
        if (navigator.sendBeacon) {
            navigator.sendBeacon('evento', dados);
        } else {
            fetch('evento', { method: 'POST', body: dados, keepalive: true }).catch(() => {});
        }
    };
    document.addEventListener('click', (e) => {
        const el = e.target.closest('[data-evento]');
        if (el && el.tagName !== 'FORM') enviarEvento(el.dataset.evento);
    });

    /* ---------- Formulário de contato: estado de envio ---------- */
    document.querySelectorAll('.form-contato').forEach(form => {
        form.addEventListener('submit', () => {
            if (form.dataset.evento) enviarEvento(form.dataset.evento);
            const botao = form.querySelector('button[type="submit"]');
            form.classList.add('enviando');
            form.setAttribute('aria-busy', 'true');
            if (botao) {
                botao.textContent = form.dataset.enviando || 'Enviando…';
                // Desativa depois do envio começar, para não bloquear o próprio envio
                esperar(() => { botao.disabled = true; }, 0);
            }
        });
    });
    /* ---------- Rascunho do formulário: só no navegador, só nesta aba (sessionStorage) ----------
       Se o envio falhar (sessão expirada, limite, campo vazio), a página volta com o texto preenchido.
       Envio aceito (?contato=ok) apaga o rascunho. A política de privacidade conta isso na seção 5. */
    const CHAVE_RASCUNHO = 'rascunho-contato';
    document.querySelectorAll('.form-contato').forEach(form => {
        const campos = [...form.querySelectorAll('input[name="nome"], input[name="contato"], input[name="ramo"], textarea[name="mensagem"]')];
        if (new URLSearchParams(location.search).get('contato') === 'ok') {
            try { sessionStorage.removeItem(CHAVE_RASCUNHO); } catch (e) { /* armazenamento bloqueado */ }
            return;
        }
        let rascunho = null;
        try { rascunho = JSON.parse(sessionStorage.getItem(CHAVE_RASCUNHO) || 'null'); } catch (e) { rascunho = null; }
        if (rascunho && typeof rascunho === 'object') {
            campos.forEach(c => { if (!c.value && typeof rascunho[c.name] === 'string') c.value = rascunho[c.name]; });
        }
        form.addEventListener('input', () => {
            const dados = Object.fromEntries(campos.map(c => [c.name, c.value]));
            try { sessionStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(dados)); } catch (e) { /* só não guarda */ }
        });
    });

    // Depois do envio, o aviso já está na página: tira "?contato=..." e "#contato" do endereço para ele ficar limpo
    // Rola até o aviso do formulário (não depende do navegador achar o #contato) e só então limpa o endereço
    if (new URLSearchParams(location.search).has('contato')) {
        const irAoAviso = () => {
            const aviso = document.getElementById('aviso-contato');
            if (aviso) aviso.scrollIntoView({ behavior: 'instant', block: 'center' });
            history.replaceState(history.state, '', location.pathname);
        };
        if (document.readyState === 'complete') irAoAviso();
        else window.addEventListener('load', () => setTimeout(irAoAviso, 200));
    }

    // Ao voltar pelo botão "voltar" do navegador, o formulário volta ao estado normal
    window.addEventListener('pageshow', (e) => {
        if (!e.persisted) return;
        document.querySelectorAll('.form-contato.enviando').forEach(form => {
            form.classList.remove('enviando');
            form.removeAttribute('aria-busy');
            const botao = form.querySelector('button[type="submit"]');
            if (botao) botao.disabled = false;
        });
    });

    /* ---------- Acordeões (FAQ e "Saiba mais"): abre e fecha com altura animada ---------- */
    document.querySelectorAll('details[data-animar]').forEach(det => {
        const resumo = det.querySelector('summary');
        const conteudo = det.querySelector('[data-corpo]');
        if (!resumo || !conteudo || semMovimento || !conteudo.animate) return;
        let animacao = null;
        // Estado desejado (aberto/fechado): det.open só muda no fim do fechamento, então não serve
        // para saber o que fazer num clique dado no meio da animação
        let aberto = det.open;
        det.addEventListener('toggle', () => { if (!animacao) aberto = det.open; });
        resumo.addEventListener('click', (e) => {
            e.preventDefault();
            // Clique no meio da animação: parte da altura em que o conteúdo está agora
            let inicio = null;
            if (animacao) {
                inicio = conteudo.getBoundingClientRect().height;
                animacao.onfinish = null;
                animacao.cancel();
                animacao = null;
            }
            const abrindo = !aberto;
            aberto = abrindo;
            if (abrindo) det.open = true;
            const altura = conteudo.scrollHeight;
            const de = (inicio !== null ? inicio : (abrindo ? 0 : altura)) + 'px';
            const quadros = abrindo
                ? [{ height: de, opacity: inicio !== null ? 1 : 0 }, { height: altura + 'px', opacity: 1 }]
                : [{ height: de, opacity: 1 }, { height: '0px', opacity: 0 }];
            // Durações do site: abrir no tempo padrão (0,4 s), fechar no rápido (0,15 s): o que sai some mais depressa
            const atual = conteudo.animate(quadros, { duration: abrindo ? 400 : 150, easing: 'cubic-bezier(.16, 1, .3, 1)' });
            animacao = atual;
            atual.onfinish = () => {
                if (animacao === atual) animacao = null;
                if (!abrindo) det.open = false;
            };
        });
    });

    /* ---------- Rolagem do terminal: cada seção "executa" ao entrar na tela ---------- */
    const secoes = [...document.querySelectorAll('.reveal')];
    // Número de caracteres do rótulo, para a digitação andar uma letra por passo
    const prepararRotulo = (secao) => {
        secao.querySelectorAll('.rotulo').forEach(r => r.style.setProperty('--n', String(Math.max(4, r.textContent.trim().length))));
    };
    const numerar = (secao) => {
        secao.querySelectorAll('.etiquetas > li, .linha-tempo > li, .etapas > li, .faq > details, .campo, .form-contato .btn').forEach(el => {
            const irmaos = [...el.parentElement.children].filter(c => c.matches('li, details, .campo, .btn'));
            el.style.setProperty('--i', String(Math.min(Math.max(0, irmaos.indexOf(el)), 7))); // até 7: o último começa em 0,4 s
        });
    };
    if (temObservador && !semMovimento) {
        // Só esconde (classe "aguarda") o que ainda está abaixo da tela: o que já aparece não pisca
        const limite = window.innerHeight * 0.92;
        // Mede todas antes de mexer em qualquer estilo: medir e escrever alternado obriga recálculos seguidos
        const abaixo = [...secoes].filter(secao => secao.getBoundingClientRect().top > limite);
        abaixo.forEach(secao => {
            prepararRotulo(secao);
            numerar(secao);
            secao.classList.add('aguarda');
        });
        const obsSecoes = new IntersectionObserver((entradas) => {
            entradas.forEach(en => {
                if (en.isIntersecting) {
                    en.target.classList.add('visivel');
                    obsSecoes.unobserve(en.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
        secoes.forEach(s => { if (s.classList.contains('aguarda')) obsSecoes.observe(s); });

        // Teclado: se o foco chega a uma seção que ainda não apareceu, ela aparece na hora
        // (sem esperar a rolagem), para o item focado nunca ficar invisível
        document.addEventListener('focusin', (e) => {
            const secao = e.target.closest && e.target.closest('.aguarda:not(.visivel)');
            if (!secao) return;
            secao.classList.add('visivel');
            obsSecoes.unobserve(secao);
        });

        // Segurança: se algo impedir o observador de disparar, nada fica escondido
        window.addEventListener('beforeprint', () => {
            secoes.forEach(s => s.classList.add('visivel'));
        });
    }

    /* ---------- Celular de exemplo no topo: troca o site a cada 10 s ----------
       Cada exemplo é uma mini-página de verdade (pasta exemplos/) num iframe reduzido. Na vez de cada exemplo, a
       mini-página rola sozinha do topo ao rodapé, devagar, e o seguinte entra. O iframe só ganha endereço (src) quando
       chega a vez dele: o atual e o seguinte carregam antes, os outros esperam.
       As bolinhas escolhem o exemplo e a contagem recomeça dali, sem parar. A troca e a rolagem param com o mouse
       sobre o celular, quando a pessoa rola ou toca a mini-página (voltam 8 s depois do último gesto), com o foco de
       teclado nas bolinhas (clique e toque não contam), com a aba escondida, com o celular fora da tela e com as
       animações pausadas (botão do rodapé ou botão ao lado das bolinhas). Com "menos movimento" no sistema não troca
       nem rola sozinho: as bolinhas e a rolagem com o dedo ou a roda do mouse continuam funcionando. */
    const vitrine = document.querySelector('.celular-exemplo');
    if (vitrine) {
        const sites = [...vitrine.querySelectorAll('.ce-site')];
        const pontos = [...vitrine.querySelectorAll('.ce-ponto')];
        const tela = vitrine.querySelector('.ce-tela');
        const endereco = vitrine.querySelector('.ce-endereco');

        // Relógio do celular: sempre a hora de Brasília, qualquer que seja o fuso do computador de quem vê.
        // Atualiza na virada de cada minuto e ao voltar para a aba (timers de abas escondidas atrasam).
        const relogio = vitrine.querySelector('.ce-hora');
        let formatoHora = null;
        try {
            formatoHora = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
        } catch (e) { /* sem suporte a fuso horário: fica a hora que veio no HTML */ }
        if (relogio && formatoHora) {
            const mostrarHora = () => { relogio.textContent = formatoHora.format(new Date()); };
            const proximoMinuto = () => {
                mostrarHora();
                esperar(proximoMinuto, 60000 - (Date.now() % 60000) + 50);
            };
            document.addEventListener('visibilitychange', () => { if (!document.hidden) mostrarHora(); });
            proximoMinuto();
        }
        const INTERVALO = 10000;      // igual a --ce-duracao (barrinha ce-enche) no CSS
        const ATRASO_ROLAGEM = 800;   // a rolagem começa um pouco depois de o exemplo entrar
        const FOLGA_FINAL = 1200;     // e chega ao rodapé um pouco antes da troca, para o rodapé ser visto
        const ESPERA_GESTO = 8000;    // depois do último gesto na mini-página, volta a trocar sozinho
        const pausas = new Set();     // motivos de pausa ativos: mouse, foco, aba, botao, pausa-botao, toque, rolagem, fora
        let atual = 0;
        let timer = null;
        let inicio = 0;           // quando a contagem atual começou
        let restante = INTERVALO; // quanto falta para a próxima troca

        const quadroDe = (site) => site.querySelector('.ce-quadro');
        // Documento da mini-página, ou null se o navegador não deixar ler (outro domínio ou cabeçalho que bloqueia)
        const documentoDe = (site) => {
            try { return quadroDe(site)?.contentDocument || null; } catch (e) { return null; }
        };

        /* Escala exata: a mini-página tem 390 px de largura e é reduzida para a largura da tela do celular.
           O CSS já tem um valor aproximado; aqui grava o exato e refaz quando o tamanho muda. */
        // A largura vem com casas decimais (clientWidth arredonda e deixaria uma fresta de meio pixel)
        const ajustarEscala = (largura) => {
            if (!tela) return;
            if (!(largura > 0)) largura = tela.clientWidth;
            if (largura > 0) tela.style.setProperty('--escala', (largura / 390).toFixed(5));
        };
        // Só o --escala muda (a largura da tela não depende dele), então o observador não entra em ciclo.
        // O observador também roda uma vez assim que começa a observar.
        if (tela && 'ResizeObserver' in window) {
            new ResizeObserver((entradas) => {
                ajustarEscala(entradas[0].contentRect.width);
                if (quadroRolagem) planejarRolagem(); // girou o celular no meio da rolagem: mede de novo e segue dali
            }).observe(tela);
        } else {
            ajustarEscala();
        }

        /* Rolagem automática da mini-página, do ponto onde ela está até o rodapé, em "duracao" ms.
           Mede a altura uma vez no começo e depois só chama scrollTo a cada quadro (nada de ler medidas no meio).
           Curva ease-in-out (seno): sai devagar, anda no meio e pousa devagar no rodapé, como alguém lendo. */
        let quadroRolagem = 0;    // id do requestAnimationFrame da rolagem em andamento
        let timerRolagem = null;  // espera antes de começar a rolar
        const pararRolagem = () => {
            cancelAnimationFrame(quadroRolagem);
            quadroRolagem = 0;
            cancelar(timerRolagem);
            timerRolagem = null;
        };
        const suave = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
        const rolarAuto = (site, duracao) => {
            pararRolagem();
            const janela = quadroDe(site)?.contentWindow;
            const doc = documentoDe(site);
            if (!janela || !doc || !doc.documentElement || duracao <= 0) return;
            const de = janela.scrollY;
            const ate = Math.max(0, doc.documentElement.scrollHeight - janela.innerHeight);
            const distancia = ate - de;
            if (distancia < 2) return;
            let comeco = 0;
            const passo = (agora) => {
                if (!comeco) comeco = agora;
                const t = Math.min(1, (agora - comeco) / duracao);
                janela.scrollTo(0, de + distancia * suave(t));
                // Para sozinho no fim; pararRolagem() também interrompe (pausa, troca de exemplo, gesto da pessoa)
                quadroRolagem = t < 1 ? requestAnimationFrame(passo) : 0;
            };
            quadroRolagem = requestAnimationFrame(passo);
        };

        // Planeja a rolagem do exemplo atual de acordo com o tempo que falta para a troca:
        // começa 800 ms depois da entrada e termina 1,2 s antes da troca (vale também ao retomar no meio)
        const planejarRolagem = () => {
            pararRolagem();
            if (semMovimento || pausas.size) return;
            const site = sites[atual];
            // Tempo que falta de verdade: com a contagem correndo, "restante" é o valor de quando ela começou
            const falta = timer ? Math.max(0, restante - (performance.now() - inicio)) : restante;
            const atraso = Math.max(0, falta - (INTERVALO - ATRASO_ROLAGEM));
            const duracao = falta - atraso - FOLGA_FINAL;
            if (duracao < 600) return; // pouco tempo: não vale a pena começar a rolar
            timerRolagem = esperar(() => { timerRolagem = null; rolarAuto(site, duracao); }, atraso);
        };

        /* Gestos da pessoa dentro da mini-página (roda do mouse, toque, clique, teclado): a rolagem automática para
           na hora, para não brigar com ela, e a troca espera 8 s depois do último gesto. */
        let timerGesto = null;
        let preso = false; // clique de mouse dentro da mini-página: a troca só volta com um clique fora do celular
        const aoGesto = (e) => {
            pararRolagem();
            pausar('rolagem');
            cancelar(timerGesto);
            timerGesto = null;
            if (e && e.type === 'pointerdown' && e.pointerType === 'mouse') {
                preso = true;
                return;
            }
            if (!preso) timerGesto = esperar(() => retomar('rolagem'), ESPERA_GESTO);
        };
        // Clique (ou toque) fora do celular: a troca volta na hora, com a contagem inteira de novo.
        // Solta todas as pausas feitas pela pessoa (clique, mouse, foco, toque), não só a do clique: se uma delas
        // ficasse presa (por exemplo, o mouse saiu do iframe sem a página principal perceber), a troca nunca voltaria.
        // Fase de captura: vale mesmo que algum elemento da página segure o evento. Cliques dentro do iframe não chegam
        // aqui (são de outro documento); os da moldura e das bolinhas são ignorados.
        const PAUSAS_DA_PESSOA = ['rolagem', 'mouse', 'foco', 'toque'];
        const soltarPausasDaPessoa = () => {
            fecharAbas();
            preso = false;
            cancelar(timerGesto);
            timerGesto = null;
            cancelar(timerToque);
            PAUSAS_DA_PESSOA.forEach(motivo => pausas.delete(motivo));
            restante = INTERVALO;
            if (pausas.size) return; // ainda pausado por outro motivo (botão de pausa, aba escondida)
            vitrine.classList.remove('pausado');
            const ponto = pontos[atual];
            if (ponto) { ponto.classList.remove('ativo'); void ponto.offsetWidth; ponto.classList.add('ativo'); } // a barrinha recomeça do zero
            agendar();
        };
        document.addEventListener('pointerdown', (e) => {
            if (vitrine.contains(e.target)) return;
            if (!preso && !PAUSAS_DA_PESSOA.some(motivo => pausas.has(motivo))) return;
            soltarPausasDaPessoa();
        }, { passive: true, capture: true });
        // O mouse saiu da tela do celular depois de a pessoa ter clicado ou rolado lá dentro: a troca volta na hora,
        // sem precisar de um clique fora. Só passar o mouse por cima (sem gesto) segue o caminho normal, pelo retomar('mouse').
        const mouseSaiu = () => {
            // Com a tela de abas aberta, tirar o mouse não fecha: só clique fora, "Concluído" ou Esc
            if (abas?.classList.contains('escolhendo')) { retomar('mouse'); return; }
            if (preso || pausas.has('rolagem')) soltarPausasDaPessoa();
        };

        const documentosOuvidos = new WeakSet();
        const ouvirGestos = (doc) => {
            if (documentosOuvidos.has(doc)) return;
            documentosOuvidos.add(doc);
            ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(tipo => doc.addEventListener(tipo, aoGesto, { passive: true }));
            // O ponteiro que entra direto no iframe não é visto pela página principal: o próprio documento avisa
            doc.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !pausas.has('mouse')) pausar('mouse'); }, { passive: true });
            // O mouse sair da tela (para a moldura ou para fora do celular) é visto pelo próprio documento da mini-página
            doc.documentElement.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') mouseSaiu(); }, { passive: true });
        };

        // Mini-página pronta: confere se dá para ler o documento; se não der, fica o fundo de espera (nome e endereço)
        const aoCarregar = (site) => {
            const doc = documentoDe(site);
            if (!doc || !doc.body || !doc.body.childElementCount) {
                site.classList.add('sem-quadro');
                return;
            }
            site.classList.remove('sem-quadro');
            ouvirGestos(doc);
            // Se é a vez dela e o tempo já está correndo, começa a rolar agora que dá para medir a altura
            if (site === sites[atual] && timer) planejarRolagem();
        };

        // Passa o data-src para o src do iframe, uma vez só
        const preparados = new WeakSet();
        const carregar = (site) => {
            const quadro = site && quadroDe(site);
            if (!quadro || preparados.has(site)) return;
            preparados.add(site);
            quadro.addEventListener('load', () => aoCarregar(site));
            if (!quadro.getAttribute('src') && quadro.dataset.src) {
                quadro.setAttribute('src', quadro.dataset.src);
            } else if (documentoDe(site)?.readyState === 'complete' && documentoDe(site).URL !== 'about:blank') {
                aoCarregar(site); // o primeiro já vem com src no HTML e pode ter carregado antes deste arquivo
            }
        };
        const carregarVez = () => {
            carregar(sites[atual]);
            carregar(sites[(atual + 1) % sites.length]);
        };

        /* Troca de exemplo como troca de aba no Chrome do iPhone (cerca de 1,2 s):
           1. a página atual encolhe até virar um cartão numa grade escura;
           2. o contorno azul passa para o cartão do próximo exemplo (a grade rola se for preciso);
           3. o cartão do próximo exemplo cresce até ocupar a tela.
           Só transform, opacity e clip-path, pela Web Animations API. Sem ela, ou com "menos movimento", a troca é direta. */
        const abas = vitrine.querySelector('.ce-abas');
        const listaAbas = abas && abas.querySelector('.ce-abas-lista');
        const barraCima = vitrine.querySelector('.ce-chrome');
        const barraBaixo = vitrine.querySelector('.ce-rodape');
        const podeAnimar = !!(tela && listaAbas && barraCima && barraBaixo && typeof tela.animate === 'function'
            && window.CSS && CSS.supports && CSS.supports('clip-path', 'inset(0px 0px 0px 0px round 4px)'));
        const DURACAO_TROCA = 1240;
        const NS_SVG = 'http://www.w3.org/2000/svg';
        vitrine.querySelectorAll('.ce-abas-n').forEach(n => { n.textContent = String(sites.length); });

        // Um cartão por exemplo: cor do negócio (a mesma classe do exemplo), nome e endereço
        const cartoes = [];
        let selecaoAba = null;
        if (podeAnimar) {
            sites.forEach((site) => {
                const nomeNegocio = site.querySelector('.ce-espera b')?.textContent || '';
                const aba = document.createElement('div');
                aba.className = 'ce-aba ' + [...site.classList].filter(c => c.startsWith('ce-') && c !== 'ce-site').join(' ');
                const cab = document.createElement('div');
                cab.className = 'ce-aba-cab';
                const icone = document.createElement('span');
                icone.className = 'ce-aba-icone';
                const titulo = document.createElement('span');
                titulo.className = 'ce-aba-titulo';
                titulo.textContent = nomeNegocio;
                const x = document.createElementNS(NS_SVG, 'svg');
                x.setAttribute('viewBox', '0 0 8 8');
                x.setAttribute('class', 'ce-aba-x');
                const tracos = document.createElementNS(NS_SVG, 'path');
                tracos.setAttribute('d', 'M1 1l6 6M7 1L1 7');
                tracos.setAttribute('stroke', 'currentColor');
                tracos.setAttribute('stroke-width', '1.2');
                tracos.setAttribute('stroke-linecap', 'round');
                x.appendChild(tracos);
                cab.append(icone, titulo, x);
                const corpo = document.createElement('div');
                corpo.className = 'ce-aba-corpo';
                const nome = document.createElement('b');
                nome.textContent = nomeNegocio;
                const dominio = document.createElement('small');
                dominio.textContent = site.dataset.endereco || '';
                corpo.append(nome, dominio);
                aba.append(cab, corpo);
                listaAbas.appendChild(aba);
                cartoes.push({ aba, corpo });
            });
            selecaoAba = document.createElement('span');
            selecaoAba.className = 'ce-aba-selecao';
            listaAbas.appendChild(selecaoAba);
        }

        let troca = null; // troca em andamento: { id, animacoes }
        let idTroca = 0;
        const limparTroca = () => {
            if (abas) abas.classList.remove('aberta');
            sites.forEach((site, i) => {
                site.classList.remove('animando');
                site.style.zIndex = '';
                site.classList.toggle('ativo', i === atual);
                site.setAttribute('aria-hidden', String(i !== atual));
            });
            if (endereco) endereco.textContent = sites[atual].dataset.endereco || '';
        };
        // Termina a troca já começada no estado final (o exemplo de destino na tela), por exemplo quando
        // a pessoa clica numa bolinha no meio da animação
        const encerrarTroca = () => {
            if (!troca) return;
            const t = troca;
            troca = null;
            t.animacoes.forEach(a => a.cancel());
            limparTroca();
        };

        const trocarAba = (de, para) => {
            const origem = sites[de];
            const destino = sites[para];
            const D = DURACAO_TROCA;
            const sai = 'cubic-bezier(.2, 0, 0, 1)';       // desacelera: encolher e crescer
            const meio = 'cubic-bezier(.4, 0, .2, 1)';      // contorno e rolagem da grade
            // Mede com a grade aberta e sem transformações; tudo em px relativos à tela
            abas.classList.add('aberta');
            const ref = tela.getBoundingClientRect();
            const rel = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - ref.left, y: r.top - ref.top, w: r.width, h: r.height }; };
            const cheio = rel(origem);
            const baixoGrade = abas.querySelector('.ce-abas-baixo').offsetHeight;
            const vistaBaixo = tela.clientHeight - baixoGrade;
            const folga = parseFloat(getComputedStyle(listaAbas).rowGap) || 8;
            const fimLista = Math.max(...cartoes.map(c => rel(c.aba).y + rel(c.aba).h));
            const rolagemMax = Math.max(0, fimLista + folga - vistaBaixo);
            const rolagemPara = (i) => Math.max(0, Math.min(rolagemMax, rel(cartoes[i].aba).y + rel(cartoes[i].aba).h + folga - vistaBaixo));
            const offDe = rolagemPara(de);
            const offPara = rolagemPara(para);
            const raio = parseFloat(getComputedStyle(cartoes[de].corpo).borderTopLeftRadius) || 0;
            // A mini-página reduzida até o tamanho do corpo do cartão (a parte de baixo é cortada, como no Chrome)
            const noCartao = (i, off) => {
                const g = rel(cartoes[i].corpo);
                const esc = g.w / cheio.w;
                return {
                    transform: 'translate(' + (g.x - cheio.x) + 'px, ' + (g.y - off - cheio.y) + 'px) scale(' + esc + ')',
                    clipPath: 'inset(0px 0px ' + Math.max(0, cheio.h - g.h / esc) + 'px 0px round ' + (raio / esc) + 'px)'
                };
            };
            const naTela = { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0px 0px 0px 0px round 0px)' };
            const abaDe = cartoes[de].aba;
            const abaPara = cartoes[para].aba;
            Object.assign(selecaoAba.style, { left: abaDe.offsetLeft + 'px', top: abaDe.offsetTop + 'px', width: abaDe.offsetWidth + 'px', height: abaDe.offsetHeight + 'px' });
            const dxSel = abaPara.offsetLeft - abaDe.offsetLeft;
            const dySel = abaPara.offsetTop - abaDe.offsetTop;

            origem.classList.add('animando');
            origem.style.zIndex = '2';
            destino.classList.add('animando');
            destino.style.zIndex = '3';
            const animacoes = [];
            const nova = (el, quadros, opcoes) => { const a = el.animate(quadros, opcoes); animacoes.push(a); return a; };
            // Grade: aparece junto com o encolher, some no fim do crescer
            nova(abas, [{ opacity: 0, offset: 0 }, { opacity: 1, offset: 200 / D }, { opacity: 1, offset: 960 / D }, { opacity: 0, offset: 1 }], { duration: D, fill: 'both' });
            // Barras do Chrome saem logo no começo e voltam no fim
            [barraCima, barraBaixo].forEach(b => nova(b, [{ opacity: 1, offset: 0 }, { opacity: 0, offset: 140 / D }, { opacity: 0, offset: 960 / D }, { opacity: 1, offset: 1 }], { duration: D, fill: 'both' }));
            // 1. a página atual encolhe até o cartão; quando a grade rola, ela vai junto (o mesmo movimento da grade)
            // e some logo depois, deixando à mostra o cartão dela. Se ficasse parada, apareceria em cima do cartão errado.
            nova(origem, [
                Object.assign({ offset: 0, easing: sai }, naTela),
                Object.assign({ offset: 400 / D, easing: meio }, noCartao(de, offDe)),
                Object.assign({ offset: 720 / D }, noCartao(de, offPara)),
                Object.assign({ offset: 1 }, noCartao(de, offPara))
            ], { duration: D, fill: 'both' });
            nova(origem, [
                { opacity: 1, offset: 0 },
                { opacity: 1, offset: 400 / D },
                { opacity: 0, offset: 520 / D },
                { opacity: 0, offset: 1 }
            ], { duration: D, fill: 'both' });
            // 2. o contorno azul passa para o cartão do próximo, e a grade rola junto
            nova(selecaoAba, [
                { opacity: 0, transform: 'translate(0px, 0px)', offset: 0 },
                { opacity: 1, transform: 'translate(0px, 0px)', offset: 260 / D },
                { opacity: 1, transform: 'translate(0px, 0px)', offset: 400 / D, easing: meio },
                { opacity: 1, transform: 'translate(' + dxSel + 'px, ' + dySel + 'px)', offset: 720 / D },
                { opacity: 1, transform: 'translate(' + dxSel + 'px, ' + dySel + 'px)', offset: 800 / D },
                { opacity: 0, transform: 'translate(' + dxSel + 'px, ' + dySel + 'px)', offset: 1 }
            ], { duration: D, fill: 'both' });
            nova(listaAbas, [
                { transform: 'translateY(' + (-offDe) + 'px)', offset: 0 },
                { transform: 'translateY(' + (-offDe) + 'px)', offset: 400 / D, easing: meio },
                { transform: 'translateY(' + (-offPara) + 'px)', offset: 720 / D },
                { transform: 'translateY(' + (-offPara) + 'px)', offset: 1 }
            ], { duration: D, fill: 'both' });
            // 3. o próximo cresce do cartão até a tela (invisível até a hora dele)
            nova(destino, [
                Object.assign({ opacity: 0, offset: 0 }, noCartao(para, offPara)),
                Object.assign({ opacity: 1, offset: .001 }, noCartao(para, offPara)),
                Object.assign({ opacity: 1, offset: 1 }, naTela)
            ], { delay: 780, duration: 420, easing: sai, fill: 'both' });

            const id = ++idTroca;
            troca = { id, animacoes };
            // O endereço muda quando as barras estão escondidas
            esperar(() => { if (troca && troca.id === id && endereco) endereco.textContent = destino.dataset.endereco || ''; }, 500);
            Promise.all(animacoes.map(a => a.finished)).then(() => {
                if (!troca || troca.id !== id) return;
                troca = null;
                animacoes.forEach(a => a.cancel());
                limparTroca();
            }).catch(() => { /* animação cancelada por uma nova troca: quem cancelou já arrumou o estado */ });
        };

        const atualizar = (parcial) => {
            if (!parcial) {
                sites.forEach((site, i) => {
                    const ativo = i === atual;
                    site.classList.toggle('ativo', ativo);
                    site.setAttribute('aria-hidden', String(!ativo));
                });
            }
            pontos.forEach((ponto, i) => {
                const ativo = i === atual;
                // Reinicia a barrinha do zero sem forçar o navegador a recalcular a página inteira
                if (ativo && ponto.classList.contains('ativo') && ponto.getAnimations) {
                    ponto.getAnimations({ subtree: true }).forEach(a => { a.currentTime = 0; });
                }
                ponto.classList.toggle('ativo', ativo);
                ponto.setAttribute('aria-current', String(i === atual));
            });
            if (endereco && !parcial) endereco.textContent = sites[atual].dataset.endereco || '';
            botaoVoltar?.setAttribute('aria-disabled', String(atual === 0));
            botaoAvancar?.setAttribute('aria-disabled', String(atual === sites.length - 1));
        };

        const botaoVoltar = vitrine.querySelector('.ce-voltar');
        const botaoAvancar = vitrine.querySelector('.ce-avancar');
        const botaoAbas = vitrine.querySelector('.ce-ver-abas');
        const fecharAbas = () => {
            if (!abas || !abas.classList.contains('escolhendo')) return;
            const tinhaFoco = abas.contains(document.activeElement);
            abas.classList.remove('escolhendo', 'aberta');
            abas.setAttribute('aria-hidden', 'true');
            botaoAbas?.setAttribute('aria-expanded', 'false');
            if (tinhaFoco) botaoAbas?.focus({ preventScroll: true });
        };

        // "modo": quando a pessoa mexe nos botões do celular, a entrada é curta (desliza ou cresce), sem a grade de abas
        const mostrar = (i, modo) => {
            fecharAbas();
            const novo = (i + sites.length) % sites.length;
            pararRolagem();
            encerrarTroca(); // uma troca ainda em andamento termina na hora, no exemplo de destino
            const anterior = atual;
            atual = novo;
            // O exemplo que entra começa sempre do topo
            documentoDe(sites[atual])?.defaultView?.scrollTo(0, 0);
            if (vistaPronta) carregarVez();
            // Sem animar: "menos movimento" no sistema, animações pausadas no rodapé, aba escondida ou tela sem tamanho (nada a medir)
            if (!modo && novo !== anterior && podeAnimar && !semMovimento && !pausadas() && !document.hidden && tela.clientWidth > 0 && tela.clientHeight > 0) {
                atualizar(true);
                trocarAba(anterior, novo);
            } else {
                atualizar();
                if (modo && novo !== anterior && !semMovimento && !pausadas()) {
                    const de = modo === 'crescer' ? 'scale(.8)' : 'translateX(' + (novo > anterior ? 100 : -100) + '%)';
                    sites[atual].animate?.([{ transform: de, opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2, 0, 0, 1)' });
                }
            }
        };

        const agendar = () => {
            cancelar(timer);
            timer = null;
            pararRolagem();
            if (semMovimento || pausas.size) return;
            inicio = performance.now();
            timer = esperar(() => {
                restante = INTERVALO;
                mostrar(atual + 1);
                agendar();
            }, restante);
            planejarRolagem();
        };

        const pausar = (motivo) => {
            if (!pausas.size && timer) {
                cancelar(timer);
                timer = null;
                restante = Math.max(0, restante - (performance.now() - inicio));
            }
            pararRolagem();
            pausas.add(motivo);
            vitrine.classList.add('pausado');
        };
        const retomar = (motivo) => {
            if (!pausas.delete(motivo) || pausas.size) return;
            vitrine.classList.remove('pausado');
            agendar();
        };

        // Toque no celular: pausa a troca enquanto a pessoa olha e retoma 8 s depois do último toque
        let timerToque = null;
        vitrine.addEventListener('pointerdown', (e) => {
            if (e.pointerType !== 'touch') return;
            pausar('toque');
            cancelar(timerToque);
            timerToque = esperar(() => retomar('toque'), ESPERA_GESTO);
        });

        pontos.forEach((ponto, i) => ponto.addEventListener('click', () => {
            restante = INTERVALO;
            mostrar(i);
            agendar();
        }));

        // Botões do celular. Quem mexe segura a troca automática, que volta 8 s depois (com a tela de abas aberta, não volta)
        const usar = () => {
            preso = false;
            cancelar(timerGesto);
            timerGesto = null;
            pausar('rolagem');
            restante = INTERVALO;
            if (!abas?.classList.contains('escolhendo')) timerGesto = esperar(() => retomar('rolagem'), ESPERA_GESTO);
        };
        const navegar = (passo) => {
            const i = atual + passo;
            if (i >= 0 && i < sites.length) mostrar(i, 'deslizar'); // nas pontas não dá a volta, como num navegador
            usar();
        };
        botaoVoltar?.addEventListener('click', () => navegar(-1));
        botaoAvancar?.addEventListener('click', () => navegar(1));
        const escolher = (i) => { mostrar(i, 'crescer'); usar(); };
        cartoes.forEach(({ aba }, i) => {
            aba.setAttribute('role', 'button');
            aba.tabIndex = 0;
            aba.setAttribute('aria-label', 'Abrir ' + aba.textContent);
            aba.addEventListener('click', () => escolher(i));
            aba.addEventListener('keydown', (e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                escolher(i);
            });
        });
        botaoAbas?.addEventListener('click', () => {
            if (!cartoes.length) return;
            pararRolagem();
            encerrarTroca();
            abas.classList.add('aberta', 'escolhendo');
            abas.removeAttribute('aria-hidden');
            botaoAbas.setAttribute('aria-expanded', 'true');
            cartoes.forEach(({ aba }, i) => aba.classList.toggle('atual', i === atual));
            cartoes[atual].aba.focus({ preventScroll: true });
            const janela = abas.querySelector('.ce-abas-janela');
            janela.scrollTop = cartoes[atual].aba.offsetTop + cartoes[atual].aba.offsetHeight - janela.clientHeight + 8;
            usar();
        });
        const concluir = () => { fecharAbas(); usar(); };
        abas?.querySelector('.ce-abas-ok')?.addEventListener('click', concluir);
        abas?.addEventListener('keydown', (e) => { if (e.key === 'Escape') concluir(); });

        const moldura = vitrine.querySelector('.ce-moldura');
        // Só o mouse de verdade pausa: no celular, tocar no aparelho não deve travar a troca
        if (moldura) {
            moldura.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pausar('mouse'); });
            moldura.addEventListener('pointerleave', (e) => {
                if (e.pointerType !== 'mouse') return;
                if (preso || pausas.has('rolagem')) mouseSaiu();
                else retomar('mouse');
            });
        }
        // Clicar numa bolinha também dá foco a ela; só o foco vindo do teclado (Tab) pausa.
        // Safari antigo (antes do 15.4) não conhece :focus-visible e daria erro: lá, qualquer foco pausa.
        const focoTeclado = (el) => { try { return el.matches(':focus-visible'); } catch (e) { return true; } };
        vitrine.addEventListener('focusin', (e) => { if (focoTeclado(e.target)) pausar('foco'); });
        vitrine.addEventListener('focusout', (e) => { if (!vitrine.contains(e.relatedTarget)) retomar('foco'); });
        document.addEventListener('visibilitychange', () => (document.hidden ? pausar('aba') : retomar('aba')));

        // Botão "Pausar animações" do rodapé: o movimento.js liga e desliga a classe na raiz
        // (a raiz tem outras classes que mudam; só reage quando o estado de pausa muda de fato)
        const conferirBotao = () => {
            if (pausadas() === pausas.has('botao')) return;
            if (pausadas()) pausar('botao');
            else { restante = INTERVALO; retomar('botao'); }
        };
        new MutationObserver(conferirBotao).observe(raiz, { attributes: true, attributeFilter: ['class'] });
        conferirBotao();

        // Botão de pausa ao lado das bolinhas: quem não quer o carrossel girando para sem ir ao rodapé
        const caixaPontos = vitrine.querySelector('.ce-pontos');
        if (caixaPontos) {
            const ns = 'http://www.w3.org/2000/svg';
            const icone = (classe, formas) => {
                const svg = document.createElementNS(ns, 'svg');
                svg.setAttribute('viewBox', '0 0 16 16');
                svg.setAttribute('class', classe);
                svg.setAttribute('aria-hidden', 'true');
                formas.forEach(([x, y, w, h]) => {
                    const r = document.createElementNS(ns, 'rect');
                    ['x', 'y', 'width', 'height'].forEach((k, i) => r.setAttribute(k, [x, y, w, h][i]));
                    svg.appendChild(r);
                });
                return svg;
            };
            // O botão já vem no HTML (aparece junto com as bolinhas, sem a página pular); se faltar, é criado aqui
            let botaoPausa = caixaPontos.querySelector('.ce-pausa');
            const veioNoHtml = !!botaoPausa;
            if (!botaoPausa) {
                botaoPausa = document.createElement('button');
                botaoPausa.type = 'button';
                botaoPausa.className = 'ce-pausa';
                botaoPausa.setAttribute('aria-pressed', 'false');
                botaoPausa.setAttribute('aria-label', 'Pausar a troca dos exemplos e do título');
                botaoPausa.appendChild(icone('i-pausar', [[3, 2, 3.5, 12], [9.5, 2, 3.5, 12]]));
                botaoPausa.appendChild(icone('i-tocar', [[4, 2, 3, 12], [7, 4, 3, 8], [10, 6, 2.5, 4]]));
            }
            botaoPausa.addEventListener('click', () => {
                const parar = botaoPausa.getAttribute('aria-pressed') !== 'true';
                botaoPausa.setAttribute('aria-pressed', String(parar));
                if (parar) pausar('pausa-botao');
                else { restante = INTERVALO; retomar('pausa-botao'); }
            });
            if (!veioNoHtml) caixaPontos.appendChild(botaoPausa);
        }

        /* Carregamento só quando o celular chega perto da tela (200 px antes) e pausa enquanto ele está longe:
           assim ninguém baixa mini-páginas que não vai ver e o carrossel não gira escondido. */
        let vistaPronta = !temObservador;
        if (temObservador) {
            new IntersectionObserver((entradas) => {
                const perto = entradas[entradas.length - 1].isIntersecting;
                if (perto) {
                    vistaPronta = true;
                    carregarVez();
                    retomar('fora');
                } else {
                    pausar('fora');
                }
            }, { rootMargin: '200px' }).observe(vitrine);
        } else {
            carregarVez();
        }

        atualizar();
        agendar();
    }

    // Para quem é: transforma a lista de ramos em botões e mostra, para o ramo escolhido,
    // o que o site teria e um botão de WhatsApp com a mensagem já escrita
    const seg = document.querySelector('[data-seg]');
    const itensSeg = seg ? [...seg.querySelectorAll('.seg-lista > li')] : [];
    if (seg && itensSeg.length) {
        const dados = itensSeg.map((li) => ({
            titulo: li.querySelector('strong').textContent,
            texto: li.querySelector('span').textContent,
            ramo: li.dataset.ramo,
            wa: li.dataset.wa
        }));
        const grupo = document.createElement('div');
        grupo.className = 'seg-botoes';
        grupo.setAttribute('role', 'group');
        grupo.setAttribute('aria-label', seg.dataset.grupo || '');
        const painel = document.createElement('div');
        painel.className = 'seg-painel';
        painel.setAttribute('aria-live', 'polite');
        const nome = document.createElement('h3');
        const texto = document.createElement('p');
        const acao = document.createElement('a');
        acao.className = 'btn btn-sol';
        acao.dataset.evento = 'whatsapp_contato';
        acao.target = '_blank';
        acao.rel = 'noopener noreferrer';
        painel.append(nome, texto, acao);

        const botoes = dados.map((d, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'seg-botao';
            b.textContent = d.titulo;
            b.setAttribute('aria-pressed', 'false');
            b.addEventListener('click', () => escolher(i, true));
            grupo.appendChild(b);
            return b;
        });

        let atual = -1;
        function escolher(i, animar) {
            if (i === atual) return;
            atual = i;
            botoes.forEach((b, k) => b.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
            nome.textContent = dados[i].titulo;
            texto.textContent = dados[i].texto;
            acao.textContent = (seg.dataset.botao || '').replace('{ramo}', dados[i].ramo);
            const aviso = document.createElement('span');
            aviso.className = 'sr-only';
            aviso.textContent = ' (abre em nova aba)';
            acao.appendChild(aviso);
            acao.href = dados[i].wa;
            if (animar && !semMovimento && painel.animate) {
                painel.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
                    { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
            }
        }

        // Escolhe o primeiro ramo antes de o painel entrar na página, para o leitor de tela não anunciá-lo ao carregar
        escolher(0, false);
        seg.classList.add('seg-ativo');
        seg.append(grupo, painel);
    }

    /* ---------- Endereço limpo: rola até a seção sem colocar #seção na barra ---------- */
    const limparEndereco = () => history.replaceState(history.state, '', location.pathname + location.search);

    document.addEventListener('click', (ev) => {
        if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
        const link = ev.target.closest && ev.target.closest('a[href*="#"]');
        if (!link || link.target === '_blank' || link.origin !== location.origin
            || link.pathname !== location.pathname || link.search !== location.search) return;
        const id = decodeURIComponent(link.hash.slice(1));
        const alvo = id && document.getElementById(id);
        if (!alvo || id === 'nav') return; // #nav é o menu do celular: tem tratamento próprio
        ev.preventDefault();
        rolarAte(alvo);
        if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
        alvo.focus({ preventScroll: true });
        limparEndereco();
    });

    // Chegou de outra página (ex.: /servicos/x → /#contato): o navegador rola até a seção, depois o #seção sai do endereço
    if (location.hash && location.hash !== '#nav') {
        window.addEventListener('load', () => setTimeout(limparEndereco, 150));
    }
    // Endereço com #seção digitado ou colado na mesma página
    window.addEventListener('hashchange', () => {
        if (location.hash && location.hash !== '#nav') setTimeout(limparEndereco, 150);
    });

    // Estado inicial da rolagem (por exemplo, ao recarregar no meio da página)
    processarRolagem();
})();
