'use strict';
// As duas formas de executar o laboratório compartilham as regras de edição.
// O estado só muda por uma ação da simulação. Nenhuma ação recebe um papel do cliente.
(function (root) {
  const nome = 'SPHUNTER';
  const original = 'Redação O Farol';
  const manchete = 'A cidade em outra frequência';
  const inicio = () => ({ numero: 1, titulo: manchete, assinatura: original });
  const etapas = ['leitura', 'edicao', 'publicada', 'encerrada'];
  const perfis = ['Leitor', 'Administrador', 'Administrador', 'Leitor'];
  const instante = () => new Date().toISOString();
  const podePublicar = s => s.etapa === 1;
  function inicial() {
    return { versao: 0, etapa: 0, criado: instante(), capa: inicio(), historico: [] };
  }
  function tituloValido(s) {
    return typeof s === 'string' && s.trim().length >= 6 && s.trim().length <= 60 &&
      !/[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s);
  }
  function valida(s) {
    return s && Number.isSafeInteger(s.versao) && s.versao >= 0 &&
      Number.isInteger(s.etapa) && etapas[s.etapa] && Number.isFinite(Date.parse(s.criado)) &&
      s.capa && s.capa.numero === (s.etapa >= 2 ? 2 : 1) &&
      s.capa.assinatura === (s.etapa >= 2 ? nome : original) && tituloValido(s.capa.titulo) &&
      Array.isArray(s.historico) && s.historico.length === Math.min(s.versao, 100) &&
      s.historico.every(h => h && typeof h.texto === 'string' && Number.isFinite(Date.parse(h.quando)));
  }
  function decidir(s, acao) {
    if (!acao || acao.versao !== s.versao)
      return { status: 409, estado: s, aviso: 'A sessão mudou em outra aba. Confira a capa atual antes de continuar.' };
    const t = { ...s };
    const reg = (texto, status = 200, aviso = '') => {
      t.versao++;
      t.historico = [...s.historico, { id: t.versao, quando: instante(), texto,
        resultado: status === 200 ? 'ok' : 'negado', antes: perfis[s.etapa], depois: perfis[t.etapa],
        capa: t.capa.numero }].slice(-100);
      return { status, estado: t, aviso };
    };
    const negar = () => reg('Ação bloqueada pela regra do plantão.', 403, 'Esta ação não está disponível na etapa atual.');
    switch (acao.tipo) {
      case 'solicitar':
        if (s.etapa !== 0) return negar();
        if (acao.opcao === 'revisao') return reg('Credencial de revisão sem direito de publicação.', 403,
          'O revisor pode conferir o texto, mas só a administração pode assinar a capa. Escolha outra credencial.');
        if (acao.opcao === 'permanente') return reg('Pedido de acesso permanente recusado.', 403,
          'O acesso permanente excede a duração de um plantão. Prefira o menor prazo necessário.');
        if (acao.opcao !== 'plantao') return negar();
        t.etapa = 1;
        return reg('A redação concedeu a administração de um plantão.');
      case 'publicar':
        if (!podePublicar(s)) return negar();
        if (!tituloValido(acao.titulo)) return { status: 422, estado: s, aviso: 'Use de 6 a 60 caracteres, sem sinais < ou >.' };
        t.capa = { numero: 2, titulo: acao.titulo.trim(), assinatura: nome };
        t.etapa = 2;
        return reg('Capa publicada por ' + nome + ' · “' + t.capa.titulo + '”.');
      case 'restaurar':
        if (s.etapa !== 2) return negar();
        t.capa = inicio();
        t.etapa = 1;
        return reg('Capa original restaurada. A edição voltou para a redação.');
      case 'encerrar':
        if (s.etapa !== 2) return negar();
        t.etapa = 3;
        return reg('Acesso administrativo revogado. Capa assinada preservada.');
      case 'conferir':
        if (s.etapa !== 3) return negar();
        if (podePublicar(s)) return reg('A permissão de publicação continua ativa.', 403, 'Falha ao revogar o acesso.');
        return reg('Verificação de permissão · publicação bloqueada para leitor.');
      case 'reiniciar':
        t.etapa = 0;
        t.capa = inicio();
        t.criado = instante();
        return reg('Novo plantão iniciado com a capa original.');
      default:
        return { status: 400, estado: s, aviso: 'Ação desconhecida.' };
    }
  }
  function relatorio(s, modo) {
    return { projeto: 'SPHUNTER · O Farol · Missão 33', escopo: 'Simulação independente, sem interação com o desafio externo.',
      modo, gerado: instante(), participante: nome, etapa: etapas[s.etapa], perfil: perfis[s.etapa],
      conclusaoLocal: s.etapa === 3, capaInicial: inicio(), capaAtual: s.capa,
      totalEventos: s.versao, eventosAnterioresOmitidos: s.versao - s.historico.length, eventos: s.historico };
  }
  const modelo = { nome, original, manchete, inicial, tituloValido, valida, decidir, perfis, relatorio };
  if (typeof module !== 'undefined') module.exports = modelo;
  else root.Farol = modelo;
})(globalThis);
