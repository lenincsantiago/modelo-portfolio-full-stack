(function () {
    'use strict';
    // Assistente de perguntas e respostas, sem IA e sem enviar dados para fora do navegador.
    // Compara a pergunta com as palavras de cada assunto e responde até 4 dúvidas de uma vez.

    const LIMITE_RESPOSTAS = 4;
    const LIMIAR_PALAVRAS = 2.2;
    const RESPOSTA_PADRAO = 'Essa eu não sei responder por aqui. Mande a sua dúvida para {email} ou pelo WhatsApp, e eu respondo pessoalmente.';
    const AVISO_VARIAS = 'Respondi as principais dúvidas. Se faltou alguma, pergunte de novo, uma de cada vez.';

    function normalizar(texto) {
        return String(texto || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            // "e-mail" e "e mail" viram "email", para casar com as palavras cadastradas
            .replace(/\be[- ]mail/g, 'email')
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
    }

    function preparar(itens) {
        return (itens || [])
            .filter(i => i && i.palavras)
            .map(item => ({
                item,
                social: String(item.id || '').indexOf('social_') === 0,
                // O texto do botão e o título do assunto também contam como palavras,
                // assim a própria pergunta do botão sempre encontra a sua resposta
                // Sem repetidas: o botão que repete uma palavra cadastrada não pode contar em dobro
                palavras: [...new Set([...String(item.palavras).split(','), item.rotulo || '', item.nome || '']
                    .map(normalizar).filter(p => p.length >= 2))],
            }))
            .filter(e => e.palavras.length);
    }

    // Pontua um assunto: frase exata vale mais que palavra solta; palavras no plural ou com variação também contam
    function pontuar(mensagem, entrada) {
        const texto = normalizar(mensagem);
        const frase = ' ' + texto + ' ';
        const tokens = texto.split(' ').filter(Boolean);
        let pontos = 0;
        entrada.palavras.forEach(palavra => {
            const partes = palavra.split(' ').length;
            if (frase.indexOf(' ' + palavra + ' ') !== -1) {
                pontos += partes * 2;
            } else if (partes === 1 && palavra.length >= 4) {
                const variacao = tokens.some(t => t.indexOf(palavra) === 0 && t.length - palavra.length <= 3);
                if (variacao) pontos += 1;
            }
        });
        return pontos;
    }

    // Palavras que não ajudam a diferenciar uma pergunta de outra
    const PARADAS = new Set(('a o as os de da do das dos e em no na nos nas um uma uns umas que pra para por com se eu voce voces vc '
        + 'meu minha meus minhas seu sua seus suas tem ter como qual quais quanto quantos quantas posso pode podem faz fazem '
        + 'vai vou ao aos isso isto esse essa este esta mais muito ja sim nao aqui ai so tambem sobre depois quando onde sou '
        + 'estou ser seria entao ou mas mesmo algum alguma outro outra ola oi tudo bem').split(' '));
    function conteudo(texto) {
        return normalizar(texto).split(' ').filter(t => t.length >= 3 && !PARADAS.has(t));
    }

    // Segunda tentativa, só quando nenhum assunto casou pelas frases cadastradas.
    // Cada palavra da pergunta pesa mais quando aparece em poucos assuntos (peso IDF).
    function pontuarPorPalavras(mensagem, entradas) {
        const normais = entradas.map(e => new Set(conteudo(e.item.palavras + ' ' + (e.item.nome || ''))));
        const df = {};
        normais.forEach(conj => conj.forEach(t => { df[t] = (df[t] || 0) + 1; }));
        const N = entradas.length || 1;
        const tokens = conteudo(mensagem);
        return entradas.map((e, i) => {
            let pontos = 0;
            let casou = 0;
            tokens.forEach(t => {
                const achou = [...normais[i]].some(k => k === t || (t.length >= 5 && k.indexOf(t) === 0) || (k.length >= 5 && t.indexOf(k) === 0));
                if (achou && df[t]) {
                    pontos += Math.log(N / df[t]) + 0.2;
                    casou++;
                }
            });
            // Exige pelo menos duas palavras diferentes do mesmo assunto, para não responder por acaso
            return { e, pontos, casou };
        }).filter(r => r.casou >= 2 && r.pontos >= LIMIAR_PALAVRAS).sort((a, b) => b.pontos - a.pontos);
    }

    // Letras trocadas, a mais ou a menos entre duas palavras
    function distancia(a, b) {
        const t = [Array.from({ length: b.length + 1 }, (_, j) => j)];
        for (let i = 1; i <= a.length; i++) {
            t[i] = [i];
            for (let j = 1; j <= b.length; j++) {
                t[i][j] = Math.min(t[i - 1][j] + 1, t[i][j - 1] + 1, t[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
                // Duas letras vizinhas invertidas ("garantai") contam como um erro só
                if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) t[i][j] = Math.min(t[i][j], t[i - 2][j - 2] + 1);
            }
        }
        return t[a.length][b.length];
    }

    // "Você quis dizer?": até 3 assuntos com palavra parecida. Mesma primeira letra e tamanho próximo,
    // para uma pergunta fora do assunto ("previsão") não virar sugestão ("revisão").
    function sugerir(mensagem, entradas) {
        const vocabulario = entradas.map(e => new Set(e.palavras.flatMap(conteudo)));
        const conhecidas = new Set(vocabulario.flatMap(v => [...v]));
        const tokens = conteudo(mensagem).filter(t => t.length >= 4 && !conhecidas.has(t));
        return entradas.map((e, i) => {
            let menor = Infinity;
            let noNome = false; // a palavra parecida está no nome do assunto: ele é o principal
            const nome = new Set(conteudo(String(e.item.id).replace(/_/g, ' ') + ' ' + (e.item.nome || '')));
            tokens.forEach(t => vocabulario[i].forEach(k => {
                if (k[0] !== t[0] || Math.abs(k.length - t.length) > 1) return;
                const d = distancia(t, k);
                // 2 trocas só em palavras de 6 ou 7 letras: nas longas, "previsão" viraria "preciso"
                if (d > (t.length === 6 || t.length === 7 ? 2 : 1) || d > menor) return;
                noNome = (d === menor && noNome) || nome.has(k);
                menor = d;
            }));
            return { e, menor, noNome };
        }).filter(r => r.menor < Infinity)
            .sort((a, b) => a.menor - b.menor || b.noNome - a.noNome)
            .slice(0, 3)
            .map(r => ({ id: r.e.item.id, rotulo: r.e.item.rotulo || r.e.item.nome || r.e.item.id }));
    }

    function textoFinal(texto, email) {
        return String(texto || '').split('{email}').join(email || '');
    }

    function respostaDe(item, email) {
        return {
            tipo: 'resposta',
            texto: textoFinal(item.resposta, email),
            link: item.link || '',
            rotulo: item.rotulo || '',
            id: item.id,
        };
    }

    // Regras que só existem em contrato de site: pergunta sobre sistema ou jogo não pode herdá-las
    const CONTRATUAIS = new Set(('contrato cancelamento fidelidade multa reajuste atraso_pagamento dois_modelos fim_contrato '
        + 'servicos_extras materiais_atrasados assinatura_eletronica foro sigilo portfolio_credito dados_site_cliente garantia '
        + 'manutencao_valor taxa_liberacao revisoes codigo_propriedade suporte editar_site backup_manutencao backup '
        + 'manutencao_inclui site_fora_do_ar mensalidade').split(' '));
    const OUTRAS_FRENTES = /\b(sistemas?|jogos?|games?|softwares?|apps?|aplicativos?)\b/;

    // Retorna uma lista de respostas: { tipo: 'resposta' | 'padrao' | 'aviso' | 'sugestao', texto, link, rotulo, id, opcoes }
    function responder(mensagem, itens, email, textos) {
        const padrao = (textos && textos.padrao) || RESPOSTA_PADRAO;
        const entradas = preparar(itens);
        const normal = normalizar(mensagem);
        if (!normal) {
            return [{ tipo: 'padrao', texto: textoFinal(padrao, email) }];
        }

        const principais = entradas
            .filter(e => !e.social)
            .map(e => ({ e, pontos: pontuar(mensagem, e) }))
            .filter(r => r.pontos > 0)
            .sort((a, b) => b.pontos - a.pontos);

        // Só responde assuntos que chegam perto do melhor: evita trazer respostas sem relação
        const filtrar = (lista) => lista.length ? lista.filter(r => r.pontos >= lista[0].pontos * 0.5) : lista;

        let escolhidas = filtrar(principais);
        if (!principais.length) {
            // Saudações e agradecimentos só são respondidos quando não há outra dúvida
            escolhidas = entradas
                .filter(e => e.social)
                .map(e => ({ e, pontos: pontuar(mensagem, e) }))
                .filter(r => r.pontos > 0)
                .sort((a, b) => b.pontos - a.pontos);
        }
        if (!escolhidas.length) {
            // Última tentativa: palavras da pergunta que aparecem nos assuntos
            escolhidas = filtrar(pontuarPorPalavras(mensagem, entradas.filter(e => !e.social)));
        }

        if (!escolhidas.length) {
            const opcoes = sugerir(mensagem, entradas.filter(e => !e.social));
            if (opcoes.length) return [{ tipo: 'sugestao', texto: 'Você quis dizer?', opcoes }];
            return [{ tipo: 'padrao', texto: textoFinal(padrao, email) }];
        }

        // Sistema, jogo ou app: a regra de site dá lugar à frase de contrato deles, sem apagar as outras dúvidas.
        // Se a pessoa também falou em site, a regra de site continua (ela diz "Para sites").
        const outras = entradas.find(e => e.item.id === 'contrato_sistemas_jogos');
        if (outras && OUTRAS_FRENTES.test(normal) && escolhidas.some(r => CONTRATUAIS.has(r.e.item.id))) {
            const falaDeSite = /\bsites?\b/.test(normal);
            const resto = escolhidas.filter(r => r.e !== outras && (falaDeSite || !CONTRATUAIS.has(r.e.item.id)));
            // Quem também pergunta preço ou se eu faço continua recebendo a resposta sobre sistemas ou jogos
            const soApresentacao = !falaDeSite && !/\b(quanto custa|preco|valor|fazem)\b/.test(normal) && resto.every(r => ['jogos', 'sistemas', 'app'].includes(r.e.item.id));
            escolhidas = [{ e: outras }, ...(soApresentacao ? [] : resto)];
        }

        const respostas = escolhidas.slice(0, LIMITE_RESPOSTAS).map(r => respostaDe(r.e.item, email));
        if (escolhidas.length > LIMITE_RESPOSTAS) {
            respostas.push({ tipo: 'aviso', texto: (textos && textos.varias) || AVISO_VARIAS });
        }
        return respostas;
    }

    // Botão rápido: responde sempre o assunto do próprio botão, sem depender da busca por palavras
    function responderBotao(id, itens, email) {
        const item = (itens || []).find(i => i && i.id === id);
        return item ? [respostaDe(item, email)] : [];
    }

    // Páginas de serviço (servicos/x) e a Política também valem: são endereços do próprio site
    const linkSeguro = (href) => /^(https?:\/\/|[a-z0-9_-]+\.php|#|politica-de-privacidade$|servicos\/[a-z0-9-]+(\/[a-z0-9-]+)?$)/i.test(href || '');

    // Até 3 assuntos ligados ao que foi respondido, sem repetir o que a pessoa acabou de ler
    function relacionadosDe(respostas, itens) {
        const achar = (id) => (itens || []).find(i => i && i.id === id);
        const respondidos = respostas.filter(r => r.tipo === 'resposta').map(r => r.id);
        const ids = new Set(respondidos.flatMap(id => (achar(id) || {}).relacionados || []));
        return [...ids].filter(id => !respondidos.includes(id) && achar(id)).slice(0, 3)
            .map(id => ({ id, rotulo: achar(id).rotulo || achar(id).nome || id }));
    }

    // ----- Interface -----
    function montar(raiz) {
        let itens = [];
        try {
            itens = JSON.parse(raiz.dataset.itens || '[]');
        } catch (e) {
            itens = [];
        }
        let textos = {};
        try {
            textos = JSON.parse(raiz.dataset.textos || '{}') || {};
        } catch (e) {
            textos = {};
        }
        const txt = (chave, padrao) => (typeof textos[chave] === 'string' && textos[chave]) ? textos[chave] : padrao;
        const email = raiz.dataset.email || '';
        const wa = raiz.dataset.wa || '';
        const politica = raiz.dataset.politica || 'politica-de-privacidade';
        const semMovimento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        // Abaixo de 720px o painel cobre a página: vira janela modal (o Tab não sai dele)
        const telaPequena = window.matchMedia ? window.matchMedia('(max-width: 719px)') : { matches: false };
        // Toque: não focar o campo ao abrir, senão o teclado do celular sobe e cobre o painel
        const toque = window.matchMedia ? window.matchMedia('(pointer: coarse)') : { matches: false };

        const el = (tag, classe, texto) => {
            const n = document.createElement(tag);
            if (classe) n.className = classe;
            if (texto !== undefined) n.textContent = texto;
            return n;
        };
        const rotuloLink = (href) => {
            if (href.indexOf('politica') !== -1) return 'Abrir a Política de Privacidade';
            if (href.charAt(0) === '#') return 'Ver na página';
            if (href.indexOf('servicos/') === 0) return 'Ver detalhes';
            return 'Abrir página';
        };

        const botao = el('button', 'chat-abrir');
        botao.type = 'button';
        botao.setAttribute('aria-label', txt('botao', 'Tire suas dúvidas'));
        botao.setAttribute('aria-expanded', 'false');
        botao.setAttribute('aria-controls', 'chat-painel');
        const icone = el('span', 'chat-abrir-icone', '?');
        icone.setAttribute('aria-hidden', 'true');
        botao.appendChild(icone);
        botao.appendChild(el('span', 'chat-abrir-texto', txt('botao', 'Tire suas dúvidas')));

        const painel = el('section', 'chat-painel');
        painel.id = 'chat-painel';
        painel.setAttribute('role', 'dialog');
        painel.setAttribute('aria-labelledby', 'chat-titulo');
        painel.hidden = true;

        const cabeca = el('div', 'chat-cabeca'); // div, não header: dentro do rodapé um header vira um segundo "banner"
        const titulo = el('strong', '', txt('titulo', 'Assistente do site'));
        titulo.id = 'chat-titulo';
        const caminho = el('span', 'chat-caminho', 'visitante@site: ~/duvidas');
        caminho.setAttribute('aria-hidden', 'true');
        cabeca.appendChild(titulo);
        cabeca.appendChild(caminho);
        const fechar = el('button', 'chat-fechar', '×');
        fechar.type = 'button';
        fechar.setAttribute('aria-label', 'Fechar assistente');
        cabeca.appendChild(fechar);

        const msgs = el('div', 'chat-msgs');
        msgs.setAttribute('aria-live', 'polite');

        const form = el('form', 'chat-form');
        const campo = el('input', '');
        campo.type = 'text';
        campo.id = 'chat-campo';
        campo.name = 'duvida';
        campo.placeholder = txt('campo', 'Digite sua dúvida…');
        campo.maxLength = 200;
        // Nome fixo para leitores de tela: o texto de exemplo (com reticências) muda pelo painel e é lido mal
        campo.setAttribute('aria-label', 'Sua dúvida');
        campo.autocomplete = 'off';
        campo.setAttribute('enterkeyhint', 'send');
        const enviar = el('button', 'btn btn-sol chat-enviar', txt('enviar', 'Enviar'));
        enviar.type = 'submit';
        form.appendChild(campo);
        form.appendChild(enviar);

        painel.appendChild(cabeca);
        painel.appendChild(msgs);
        painel.appendChild(form);
        raiz.appendChild(botao);
        raiz.appendChild(painel);
        raiz.hidden = false;

        const rolar = () => { msgs.scrollTop = msgs.scrollHeight; };
        const bolha = (tipo, texto) => {
            const b = el('div', 'chat-bolha chat-' + tipo);
            if (tipo === 'bot' && !semMovimento && !document.documentElement.classList.contains('animacoes-pausadas')) {
                // Texto completo para leitores de tela; a cópia visível é "digitada" e fica escondida deles
                b.appendChild(el('p', 'sr-only', texto));
                const visivel = el('p', 'chat-digitando');
                visivel.setAttribute('aria-hidden', 'true');
                b.appendChild(visivel);
                const palavras = texto.split(' ');
                let i = 0;
                const passo = () => {
                    const noFim = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 40;
                    if (document.documentElement.classList.contains('animacoes-pausadas')) i = palavras.length - 1;
                    visivel.textContent = palavras.slice(0, ++i).join(' ');
                    if (noFim) rolar();
                    if (i < palavras.length) setTimeout(passo, 28);
                    else visivel.classList.remove('chat-digitando');
                };
                passo();
            } else {
                b.appendChild(el('p', '', texto));
            }
            msgs.appendChild(b);
            rolar();
            return b;
        };
        const linkBotao = (bolhaRef, href, rotulo, nova) => {
            const a = el('a', 'chat-link', rotulo);
            a.href = href;
            if (nova) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
            bolhaRef.appendChild(a);
        };

        let saudado = false;
        const saudar = () => {
            if (saudado) return;
            saudado = true;
            bolha('bot', txt('saudacao', 'Olá! Escreva a sua dúvida abaixo.'));
            const prontos = ['preco', 'prazo', 'o_que_faz', 'contato'].map(id => itens.find(i => i && i.id === id && i.rotulo)).filter(Boolean);
            if (prontos.length) atalhosDe(prontos);
        };

        // Botões de assunto (sugestões e perguntas relacionadas), no mesmo formato dos atalhos da saudação
        const atalhosDe = (opcoes) => {
            const linha = el('div', 'chat-atalhos');
            opcoes.forEach(o => {
                const b = el('button', 'chat-atalho', o.rotulo);
                b.type = 'button';
                b.addEventListener('click', () => perguntar(o.rotulo, o.id));
                linha.appendChild(b);
            });
            msgs.appendChild(linha);
            rolar();
        };

        const mostrarRespostas = (pergunta, respostas) => {
            respostas.forEach(r => {
                if (r.tipo === 'padrao') {
                    const b = bolha('bot', r.texto);
                    // E-mail abre o programa de e-mail direto (nova aba ficaria em branco); sem e-mail, sem botão
                    if (email) linkBotao(b, 'mailto:' + email + '?subject=' + encodeURIComponent('Dúvida pelo site') + '&body=' + encodeURIComponent(pergunta), 'Enviar e-mail', false);
                    if (wa) linkBotao(b, wa, 'Chamar no WhatsApp', true);
                    return;
                }
                if (r.tipo === 'sugestao') {
                    bolha('bot', r.texto);
                    atalhosDe(r.opcoes);
                    return;
                }
                if (r.tipo === 'aviso') {
                    bolha('bot', r.texto);
                    return;
                }
                const b = bolha('bot', r.texto);
                if (r.link && linkSeguro(r.link)) {
                    // Links para a política sempre usam o endereço atual da página de privacidade
                    let destino = r.link.indexOf('politica') !== -1 ? politica : r.link;
                    // Seção que só existe na página inicial (ex.: #processo aberto em servico.php)
                    if (destino.charAt(0) === '#' && !document.getElementById(destino.slice(1))) destino = './' + destino;
                    linkBotao(b, destino, rotuloLink(destino), false);
                }
            });
        };

        const perguntar = (texto, id) => {
            const limpo = String(texto || '').trim().slice(0, 200);
            if (!limpo) return;
            saudar();
            bolha('usuario', limpo);
            if (!id && comando(limpo)) return;
            const doBotao = id ? responderBotao(id, itens, email) : [];
            const respostas = doBotao.length ? doBotao : responder(limpo, itens, email, textos);
            mostrarRespostas(limpo, respostas);
            const relacionados = relacionadosDe(respostas, itens);
            if (relacionados.length) atalhosDe(relacionados);
        };

        // Assistente e terminal são o mesmo cérebro: ls, cat jogos, whoami, sudo contratar e os easter eggs funcionam aqui.
        // Devolve true quando tratou o texto como comando; false manda para a busca de perguntas.
        const comando = (texto) => {
            const L = window.TerminalLogica;
            const r = L && L.resolver(texto);
            if (!r) return false;
            if (r.tipo === 'rolar' && !/^(cat|cd|ls)\s|^\.\/|^whoami$/i.test(texto.trim())) return false;
            if (r.tipo === 'rolar') {
                const alvo = document.querySelector(r.alvo);
                const b = bolha('bot', '> abrindo ' + r.comando + '…');
                if (!alvo) { linkBotao(b, './' + r.alvo, 'Ver na página inicial', false); return true; }
                if (telaPequena.matches) { alternar(false); }
                setTimeout(() => {
                    (window.SiteRolar || ((x) => x.scrollIntoView()))(alvo);
                    if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
                    if (telaPequena.matches) alvo.focus({ preventScroll: true });
                }, 250);
                return true;
            }
            if (r.tipo === 'sudo') {
                const b = bolha('bot', 'Permissão concedida. Me conte sobre o seu projeto e eu respondo com um orçamento.');
                if (wa) linkBotao(b, wa, 'Chamar no WhatsApp', true);
                return true;
            }
            if (r.tipo === 'easter') {
                bolha('bot', r.nome === 'rm' ? 'Permissão negada. Bela tentativa.' : '> executando ' + r.nome + '…');
                if (r.nome !== 'rm') document.dispatchEvent(new CustomEvent('cyber-ovo', { detail: r.nome }));
                return true;
            }
            if (r.tipo === 'comando' && r.nome === 'limpar') {
                msgs.textContent = '';
                saudado = false;
                saudar();
                return true;
            }
            if (r.tipo === 'comando' && (r.nome === 'ajuda' || r.nome === 'ls')) {
                bolha('bot', 'Pergunte do seu jeito (ex.: quanto custa um site?) ou toque num atalho. Quem gosta de terminal pode usar: ls, cat sites, cat software, cat jogos, whoami, sudo contratar, limpar.');
                return true;
            }
            return false;
        };

        // Outros botões que abrem o assistente (ex.: no fim das perguntas frequentes). Ao fechar,
        // o foco volta para quem abriu; no celular o botão flutuante fica escondido pelo CSS.
        const atalhos = [...document.querySelectorAll('[data-abrir-assistente]')];
        let origem = botao;
        const devolverFoco = () => {
            const alvo = origem && origem.getClientRects().length ? origem : botao;
            alvo.focus();
        };

        const alternar = (aberto) => {
            painel.hidden = !aberto;
            botao.setAttribute('aria-expanded', String(aberto));
            atalhos.forEach(a => a.setAttribute('aria-expanded', String(aberto)));
            botao.hidden = aberto;
            document.documentElement.classList.toggle('chat-aberto', aberto);
            painel.setAttribute('aria-modal', String(aberto && telaPequena.matches));
            if (aberto) {
                if (!semMovimento) {
                    painel.classList.remove('abrindo');
                    void painel.offsetWidth; // reinicia a animação de abertura
                    painel.classList.add('abrindo');
                }
                saudar();
                (toque.matches ? fechar : campo).focus({ preventScroll: true });
            }
        };

        botao.addEventListener('click', () => { origem = botao; alternar(true); });
        atalhos.forEach(a => {
            a.hidden = false;
            a.addEventListener('click', (e) => { e.preventDefault(); origem = a; alternar(true); });
        });
        fechar.addEventListener('click', () => { alternar(false); devolverFoco(); });
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            perguntar(campo.value);
            campo.value = '';
        });
        // Clicar fora do painel também fecha. O caminho do clique é lido na hora em que ele acontece: os botões de
        // pergunta são refeitos a cada resposta e, depois disso, já não estariam dentro do painel. Se o gesto
        // começou dentro (selecionar texto e soltar fora) ou foi num botão que abre o assistente, não fecha.
        let comecouDentro = false;
        const dentro = (e) => e.composedPath().some(n => n === painel || n === botao || atalhos.includes(n));
        document.addEventListener('pointerdown', (e) => { comecouDentro = dentro(e); }, true);
        document.addEventListener('click', (e) => {
            const ignorar = painel.hidden || comecouDentro || dentro(e);
            comecouDentro = false; // um clique pelo teclado não tem pointerdown: não herda o gesto anterior
            if (ignorar) return;
            alternar(false); // o foco fica onde a pessoa clicou, não volta para o botão
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !painel.hidden) { alternar(false); devolverFoco(); }
            const digitandoFora = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !painel.contains(e.target);
            if ((e.ctrlKey || e.metaKey) && !e.altKey && !digitandoFora && String(e.key).toLowerCase() === 'k') {
                e.preventDefault();
                if (painel.hidden) { origem = document.activeElement || botao; alternar(true); } else campo.focus();
            }
            if (e.key === 'Tab' && !painel.hidden && telaPequena.matches) {
                const focaveis = [...painel.querySelectorAll('button, a[href], input')].filter(x => x.getClientRects().length);
                if (!focaveis.length) return;
                const primeiro = focaveis[0];
                const ultimo = focaveis[focaveis.length - 1];
                const atual = document.activeElement;
                if (!painel.contains(atual)) { e.preventDefault(); primeiro.focus(); }
                else if (e.shiftKey && atual === primeiro) { e.preventDefault(); ultimo.focus(); }
                else if (!e.shiftKey && atual === ultimo) { e.preventDefault(); primeiro.focus(); }
            }
        });
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { normalizar, responder, responderBotao, preparar, pontuar, linkSeguro, relacionadosDe };
    }
    if (typeof window !== 'undefined') window.Assistente = { responder };
    if (typeof document !== 'undefined') {
        const raiz = document.getElementById('assistente');
        if (raiz) montar(raiz);
    }
})();
