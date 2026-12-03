// Assistente: qual assunto responde cada pergunta. Rodar: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../assets/js/assistente.js');
const base = require('../data/site.json').assistente;
const primeiro = (q) => { const r = A.responder(q, base, 'a@b.c')[0]; return r.id || r.tipo; };
const resposta = (id) => base.find(i => i.id === id).resposta;

test('todo link da base é aceito, inclusive o da Política', () => {
    base.filter(i => i.link).forEach(i => assert.ok(A.linkSeguro(i.link), i.id));
    assert.equal(A.linkSeguro('javascript:alert(1)'), false);
});
test('respostas de privacidade seguem a Política', () => {
    assert.match(resposta('ip'), /3 meses/);
    assert.match(resposta('ip'), /hospeda/);
    assert.match(resposta('dados_coletados'), /registro de segurança/);
    assert.match(resposta('venda_dados'), /provedor de e-mail/);
});

const ESPERADO = {
  preco: ['bom dia, quanto custa?', 'quanto é um site pra minha padaria', 'qual o valor'],
  social_saudacao: ['oi'],
  pagamento: ['vcs parcelam no cartão?', 'aceita pix?'],
  mensalidade: ['quanto fica a mensalidade', 'posso contratar sem mensalidade', 'quero só o site, sem pagar todo mês'],
  fidelidade: ['tem fidelidade?'],
  cancelamento: ['posso cancelar quando quiser?', 'quero cancelar meu contrato', 'reembolso'],
  multa: ['qual a multa'],
  reajuste: ['a mensalidade tem reajuste?'],
  atraso_pagamento: ['se eu parar de pagar o que acontece', 'tem multa por atraso?'],
  contrato: ['como funciona o contrato'],
  dois_modelos: ['qual a diferença entre os dois modelos', 'o que é assinatura'],
  fim_contrato: ['o que acontece quando o contrato acaba'],
  servicos_extras: ['quero adicionar uma página nova depois'],
  materiais_atrasados: ['e se eu demorar para enviar os materiais'],
  assinatura_eletronica: ['posso assinar o contrato pelo gov.br'],
  foro: ['qual o foro do contrato'],
  sigilo: ['voces mantem sigilo das minhas informacoes'],
  portfolio_credito: ['meu site vai aparecer no seu portfólio?'],
  dados_site_cliente: ['quem cuida dos dados dos clientes no meu site'],
  codigo_propriedade: ['o site é meu?', 'o código é aberto?'],
  garantia: ['tem garantia?'],
  prazo: ['quanto tempo demora'],
  urgente: ['preciso pra semana que vem'],
  loja_virtual: ['vcs fazem loja virtual', 'quero vender online com carrinho'],
  sistemas: ['fazem sistema?', 'quanto custa um sistema', 'meu sistema funciona offline?', 'tem painel para eu mudar os preços'],
  agendamento: ['sistema de agendamento para barbearia'],
  jogos: ['fazem jogo?', 'quanto custa um jogo', 'o jogo roda no celular?', 'dá pra fazer jogo para minha escola'],
  contrato_sistemas_jogos: ['como é o contrato de um sistema', 'tem multa no contrato do jogo?', 'o sistema tem fidelidade?'],
  app: ['fazem aplicativo'],
  plataforma: ['quais tecnologias você usa', 'vc usa wordpress?'],
  editar_site: ['posso editar o site sozinho?'],
  dados_coletados: ['voces guardam meus dados?'],
  perguntas_assistente: ['o assistente grava o que eu escrevo'],
  cookies: ['usa cookies?'],
  excluir_dados: ['quero apagar meus dados'],
  privacidade: ['lgpd'],
  seguranca_dados: ['meus dados estão seguros'],
  backup: ['meu site foi hackeado'],
  site_fora_do_ar: ['meu site saiu do ar'],
  exemplos: ['posso ver exemplos?', 'tem portfólio?'],
  como_contratar: ['quero um site', 'como contratar'],
  o_que_faz: ['vocês fazem site?'],
  whatsapp_botao: ['qual seu whatsapp'],
  contato: ['qual o email'],
  atendimento_cidade: ['onde fica', 'atende em são paulo?'],
  chatbot: ['você é um robô?'],
  reclamacao: ['tenho reclamação'],
  logo: ['vcs fazem logo'],
  anuncios: ['fazem anúncio no instagram'],
  redes_sociais: ['gerenciam redes sociais'],
  manutencao_valor: ['manutenção é obrigatória?'],
  nota_fiscal: ['emite nota fiscal'],
  teste_gratis: ['tem teste grátis'],
  trabalho_parceria: ['estão contratando? quero trabalhar com você', 'voce faz curso de programação'],
  horario: ['suporte no fim de semana'],
  dominio: ['quanto custa o domínio'],
  social_agradecimento: ['obrigado tchau'],
  padrao: ['quto custa um sit', 'ajuda', 'qual a previsão do tempo', 'tem depoimentos?', '', '???', '<script>alert(1)</script>'],
};
for (const [id, perguntas] of Object.entries(ESPERADO)) {
    test('assunto ' + id, () => perguntas.forEach(q => assert.equal(primeiro(q), id, q)));
}
test('duas dúvidas na mesma mensagem', () => {
    const ids = A.responder('quanto custa e usa cookies?', base, '').map(r => r.id);
    assert.ok(ids.includes('preco') && ids.includes('cookies'));
});
test('contrato de jogo não traz regra de site', () => {
    assert.equal(A.responder('tem multa no contrato do jogo?', base, '').length, 1);
});
test('base íntegra e sem dados pessoais do contrato', () => {
    assert.equal(new Set(base.map(i => i.id)).size, base.length);
    assert.doesNotMatch(JSON.stringify(base), /\d{3}\.\d{3}\.\d{3}-\d{2}|\d{5}-\d{3}/);
});

test('erro de digitação vira sugestão, nunca resposta direta', () => {
    const [r] = A.responder('presso', base, '');
    assert.equal(r.tipo, 'sugestao');
    assert.ok(r.opcoes.length >= 1 && r.opcoes.length <= 3);
    assert.ok(r.opcoes.some(o => o.id === 'preco'));
    assert.ok(r.opcoes.every(o => o.rotulo));
    assert.equal(A.responder('fidelidde', base, '')[0].opcoes[0].id, 'fidelidade');
});

test('nomes internos do JavaScript não quebram a busca nem a sugestão', () => {
    ['constructor', '__proto__', 'toString'].forEach(q => assert.ok(['padrao', 'sugestao'].includes(primeiro(q)), q));
});

test('sugestão: letras invertidas valem uma troca e o assunto principal vem na lista', () => {
    const ids = (q) => (A.responder(q, base, '')[0].opcoes || []).map(o => o.id);
    assert.ok(ids('garantai').includes('garantia'));
    assert.ok(ids('contrto').includes('contrato'));
});

test('relacionados', () => {
    const r = A.relacionadosDe(A.responder('tem fidelidade?', base, ''), base);
    assert.deepEqual(r.map(x => x.id), ['multa', 'reajuste', 'fim_contrato']);
    assert.deepEqual(A.relacionadosDe(A.responder('oi', base, ''), base), []);
    assert.deepEqual(A.relacionadosDe(A.responder('???', base, ''), base), []);
    const ids = new Set(base.map(i => i.id));
    base.forEach(i => (i.relacionados || []).forEach(x => assert.ok(ids.has(x), i.id + ' > ' + x)));
});

const ids = (q) => A.responder(q, base, '').map(r => r.id || r.tipo);
const REGRAS_DE_SITE = ['garantia', 'multa', 'fidelidade', 'suporte', 'editar_site', 'backup_manutencao', 'backup', 'manutencao_inclui', 'site_fora_do_ar'];

test('sistema, jogo, game e app não herdam regra de site', () => {
    ['o game tem multa?', 'games tem fidelidade', 'o app tem garantia?', 'o sistema tem suporte depois de pronto?',
        'posso editar o sistema sozinho?', 'o sistema tem backup?', 'meu sistema saiu do ar'].forEach(q => {
        const r = ids(q);
        assert.equal(r[0], 'contrato_sistemas_jogos', q);
        assert.ok(!r.some(i => REGRAS_DE_SITE.includes(i)), q + ' > ' + r);
    });
});
test('a regra de sistemas não apaga as outras dúvidas', () => {
    const a = ids('quanto custa um sistema e tem garantia?');
    assert.ok(a.includes('contrato_sistemas_jogos') && a.includes('sistemas'), String(a));
    const b = ids('o site tem garantia? e vocês fazem sistema?');
    assert.ok(b.includes('garantia') && b.includes('contrato_sistemas_jogos'), String(b));
});
test('respostas com regra de contrato dizem que valem para sites', () => {
    ['suporte', 'editar_site', 'backup_manutencao', 'backup', 'manutencao_inclui', 'mensalidade', 'site_fora_do_ar'].forEach(i => assert.match(resposta(i), /para sites/i, i));
    assert.match(resposta('horario'), /manutenção de sites/);
});
test('contratos e Política sem omissão nem promessa a mais', () => {
    assert.match(resposta('fim_contrato'), /por escrito dentro desses 30 dias/);
    assert.match(resposta('fim_contrato'), /domínio é liberado/);
    assert.doesNotMatch(resposta('venda_dados'), /apenas/);
    assert.match(resposta('excluir_dados'), /lei/);
    assert.match(resposta('retencao_dados'), /12 meses/);
});
test('perguntas que iam para o assunto errado', () => {
    const casos = { atraso_pagamento: 'o site fica fora do ar se eu atrasar?', fidelidade: 'quanto tempo de fidelidade',
        retencao_dados: 'quanto tempo vocês guardam minha mensagem', venda_dados: 'meus dados vão para fora do país?',
        dois_modelos: 'qual a diferença entre criação e assinatura' };
    for (const [id, q] of Object.entries(casos)) assert.equal(primeiro(q), id, q);
});
test('toda âncora das respostas existe na página inicial', () => {
    const fs = require('node:fs');
    const pagina = ['../index.php', '../includes/rodape.php'].map(f => fs.readFileSync(require.resolve(f), 'utf8')).join('');
    base.filter(i => (i.link || '').startsWith('#')).forEach(i => assert.ok(pagina.includes('id="' + i.link.slice(1) + '"'), i.id + ' > ' + i.link));
});
