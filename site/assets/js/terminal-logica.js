/* Lógica do terminal, sem tela: decide o que um texto digitado significa.
   O assistente (assistente.js) mostra o resultado; os testes (tests/terminal.test.js) conferem as regras. */
(function (raiz) {
    'use strict';

    const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
    const limpar = (s) => semAcento(String(s).trim().toLowerCase().replace(/\s+/g, ' '));

    // Comandos que levam a uma seção da página
    const rotas = {
        'ls servicos': ['#camadas', 'servicos'],
        'cat sites': ['#camada-web', 'sites'],
        'cat web': ['#camada-web', 'sites'],
        'cat jogos': ['#camada-games', 'jogos'],
        'cat games': ['#camada-games', 'jogos'],
        'cat software': ['#camada-software', 'software'],
        './portfolio': ['#projetos', 'projetos'],
        'projetos': ['#projetos', 'projetos'],
        'whoami': ['#sobre', 'sobre'],
        'sobre': ['#sobre', 'sobre'],
        'contato': ['#contato', 'contato'],
        'cat servicos': ['#camadas', 'servicos'],
        'cat portfolio': ['#projetos', 'projetos'],
        'cat contato': ['#contato', 'contato'],
    };
    // Comandos que respondem dentro do terminal (nome usado pelo main.js)
    const comandos = ['ajuda', 'ls', 'servicos', 'preco', 'prazo', 'modelos', 'mensalidade', 'fidelidade', 'suporte', 'dominio', 'limpar'];
    const apelidos = { help: 'ajuda', clear: 'limpar', cls: 'limpar', valor: 'preco', quanto: 'preco', tempo: 'prazo', garantia: 'suporte', contrato: 'modelos' };
    const ovos = { matrix: 'matrix', hack: 'hack', 'sudo rm -rf /': 'rm', 'rm -rf /': 'rm' };

    // Nomes que aparecem no "você quis dizer" e no Tab (do jeito que a pessoa digitaria)
    const conhecidos = ['ajuda', 'ls', 'ls serviços', 'cat sites', 'cat software', 'cat jogos', './portfolio', 'whoami',
        'contato', 'sudo contratar', 'preço', 'prazo', 'modelos', 'mensalidade', 'fidelidade', 'suporte', 'domínio', 'limpar', 'matrix', 'hack'];

    const distancia = (a, b) => {
        let ant = Array.from({ length: b.length + 1 }, (_, j) => j);
        for (let i = 1; i <= a.length; i++) {
            const atual = [i];
            for (let j = 1; j <= b.length; j++) {
                atual[j] = Math.min(ant[j] + 1, atual[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            }
            ant = atual;
        }
        return ant[b.length];
    };

    // Comando mais parecido, com até 2 letras de diferença (e menos da metade da palavra: "oi" não vira "ls")
    const parecido = (cmd) => {
        let melhor = null;
        let menor = 3;
        conhecidos.forEach(c => {
            const d = distancia(cmd, semAcento(c));
            if (d < menor && d < cmd.length / 2) { menor = d; melhor = c; }
        });
        return melhor;
    };

    // Só as chaves escritas aqui valem: "constructor" ou "__proto__" não podem virar comando
    const de = (mapa, chave) => (Object.prototype.hasOwnProperty.call(mapa, chave) ? mapa[chave] : undefined);

    function resolver(texto) {
        if (!String(texto).trim()) return null;
        const cmd = limpar(texto);
        if (!cmd) return { tipo: 'livre', texto: '', sugestao: null }; // ex.: só um acento solto
        if (cmd === 'sudo contratar') return { tipo: 'sudo' };
        if (de(ovos, cmd)) return { tipo: 'easter', nome: ovos[cmd] };
        // O ls mostra "jogos/": a barra no fim vale igual. "cd pasta" faz o mesmo que "cat pasta".
        const pasta = cmd.replace(/\/+$/, '');
        const rota = de(rotas, pasta) || (pasta.startsWith('cd ') && de(rotas, 'cat ' + pasta.slice(3)));
        if (rota) return { tipo: 'rolar', alvo: rota[0], comando: rota[1] };
        const nome = de(apelidos, cmd) || cmd;
        if (comandos.includes(nome)) return { tipo: 'comando', nome };
        return { tipo: 'livre', texto: cmd, sugestao: parecido(cmd) };
    }

    // Tab: completa quando só um comando começa com o que foi digitado
    function completar(texto) {
        const inicio = limpar(texto);
        if (!inicio) return null;
        const opcoes = conhecidos.filter(c => semAcento(c).startsWith(inicio));
        return opcoes.length === 1 && semAcento(opcoes[0]) !== inicio ? opcoes[0] : null;
    }

    // Código Konami: devolve uma função que recebe cada tecla e diz true quando a sequência fecha
    function konami() {
        const seq = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
        let pos = 0;
        return (tecla) => {
            const t = String(tecla).toLowerCase();
            // Errou: recomeça, mas ↑ extra no começo mantém o "↑ ↑" já feito
            if (t === seq[pos]) pos++;
            else if (t === 'arrowup') pos = pos === 2 ? 2 : 1;
            else pos = 0;
            if (pos === seq.length) { pos = 0; return true; }
            return false;
        };
    }

    const api = { resolver, completar, konami, semAcento };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else raiz.TerminalLogica = api;
})(typeof window !== 'undefined' ? window : globalThis);
