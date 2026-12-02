// Testes da lógica do terminal. Rodar: node --test tests/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const T = require('../assets/js/terminal-logica.js');

test('comandos de navegação rolam até a seção certa', () => {
    assert.deepEqual(T.resolver('ls servicos'), { tipo: 'rolar', alvo: '#camadas', comando: 'servicos' });
    assert.deepEqual(T.resolver('ls serviços'), { tipo: 'rolar', alvo: '#camadas', comando: 'servicos' });
    assert.deepEqual(T.resolver('cat jogos'), { tipo: 'rolar', alvo: '#camada-games', comando: 'jogos' });
    assert.deepEqual(T.resolver('cat software'), { tipo: 'rolar', alvo: '#camada-software', comando: 'software' });
    assert.deepEqual(T.resolver('cat sites'), { tipo: 'rolar', alvo: '#camada-web', comando: 'sites' });
    assert.deepEqual(T.resolver('./portfolio'), { tipo: 'rolar', alvo: '#projetos', comando: 'projetos' });
    assert.deepEqual(T.resolver('whoami'), { tipo: 'rolar', alvo: '#sobre', comando: 'sobre' });
    assert.deepEqual(T.resolver('contato'), { tipo: 'rolar', alvo: '#contato', comando: 'contato' });
});

test('o que o ls mostra também abre (cat e cd)', () => {
    assert.equal(T.resolver('cat servicos').alvo, '#camadas');
    assert.equal(T.resolver('cat portfolio').alvo, '#projetos');
    assert.equal(T.resolver('cat contato').alvo, '#contato');
    assert.equal(T.resolver('cd jogos').alvo, '#camada-games');
    assert.equal(T.resolver('cd software').alvo, '#camada-software');
    assert.equal(T.resolver('cd sites').alvo, '#camada-web');
    assert.equal(T.resolver('cd servicos').alvo, '#camadas');
    assert.equal(T.resolver('cd portfolio').alvo, '#projetos');
});

test('maiúsculas, espaços extras e acentos não atrapalham', () => {
    assert.equal(T.resolver('  LS   Serviços ').alvo, '#camadas');
    assert.equal(T.resolver('Cat Jogos').alvo, '#camada-games');
});

test('ls sozinho lista as pastas', () => {
    assert.deepEqual(T.resolver('ls'), { tipo: 'comando', nome: 'ls' });
});

test('comandos antigos continuam com os mesmos nomes', () => {
    assert.deepEqual(T.resolver('ajuda'), { tipo: 'comando', nome: 'ajuda' });
    assert.deepEqual(T.resolver('help'), { tipo: 'comando', nome: 'ajuda' });
    assert.deepEqual(T.resolver('preço'), { tipo: 'comando', nome: 'preco' });
    assert.deepEqual(T.resolver('clear'), { tipo: 'comando', nome: 'limpar' });
    assert.deepEqual(T.resolver('mensalidade'), { tipo: 'comando', nome: 'mensalidade' });
});

test('sudo contratar e easter eggs', () => {
    assert.deepEqual(T.resolver('sudo contratar'), { tipo: 'sudo' });
    assert.deepEqual(T.resolver('matrix'), { tipo: 'easter', nome: 'matrix' });
    assert.deepEqual(T.resolver('hack'), { tipo: 'easter', nome: 'hack' });
    assert.deepEqual(T.resolver('sudo rm -rf /'), { tipo: 'easter', nome: 'rm' });
});

test('texto livre: vai para o assistente, com sugestão de até 2 letras de diferença', () => {
    assert.deepEqual(T.resolver('ajdua'), { tipo: 'livre', texto: 'ajdua', sugestao: 'ajuda' });
    assert.deepEqual(T.resolver('matirx'), { tipo: 'livre', texto: 'matirx', sugestao: 'matrix' });
    assert.deepEqual(T.resolver('cat jogo'), { tipo: 'livre', texto: 'cat jogo', sugestao: 'cat jogos' });
    assert.deepEqual(T.resolver('xyzxyzxyz'), { tipo: 'livre', texto: 'xyzxyzxyz', sugestao: null });
    // palavra curta não vira sugestão de comando parecido ("oi" não é "ls")
    assert.equal(T.resolver('oi').sugestao, null);
    assert.equal(T.resolver('quanto custa um site').sugestao, null);
});

test('vazio não faz nada', () => {
    assert.equal(T.resolver('   '), null);
});

test('Tab completa só quando um comando combina', () => {
    assert.equal(T.completar('who'), 'whoami');
    assert.equal(T.completar('cat j'), 'cat jogos');
    assert.equal(T.completar('ca'), null); // cat jogos, cat software, cat sites
    assert.equal(T.completar('whoami'), null); // já completo
});

test('código Konami', () => {
    const k = T.konami();
    const seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    seq.slice(0, -1).forEach(t => assert.equal(k(t), false));
    assert.equal(k('a'), true);
    // errar no meio recomeça; "A" maiúsculo também vale
    const k2 = T.konami();
    ['ArrowUp', 'x'].forEach(t => k2(t));
    seq.slice(0, -1).forEach(t => k2(t));
    assert.equal(k2('A'), true);
    // uma seta ↑ a mais no começo não estraga a sequência
    const k3 = T.konami();
    ['ArrowUp', ...seq.slice(0, -1)].forEach(t => assert.equal(k3(t), false));
    assert.equal(k3('a'), true);
});

test('nomes internos do JavaScript não quebram o terminal', () => {
    ['constructor', '__proto__', 'tostring', 'hasownproperty', 'cd constructor'].forEach(t => {
        assert.equal(T.resolver(t).tipo, 'livre', t);
    });
});

test('barra no fim do nome (como o ls mostra) também abre', () => {
    assert.equal(T.resolver('cd jogos/').alvo, '#camada-games');
    assert.equal(T.resolver('cat software/').alvo, '#camada-software');
    assert.equal(T.resolver('ls servicos/').alvo, '#camadas');
});

test('texto só com acento solto não quebra', () => {
    assert.equal(T.resolver('́').tipo, 'livre');
});

// Assistente: a base do painel precisa conhecer as três frentes
test('assistente responde sobre jogos, sistemas e garantia', () => {
    const A = require('../assets/js/assistente.js');
    const base = require('../data/site.json').assistente;
    const ids = (q) => A.responder(q, base, '').map(r => r.id);
    assert.ok(ids('vocês fazem jogos?').includes('jogos'));
    assert.ok(ids('quanto custa um jogo').includes('jogos'));
    assert.ok(ids('quero um sistema para minha empresa').includes('sistemas'));
    assert.ok(ids('tem garantia?').includes('garantia'));
});
