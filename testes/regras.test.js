'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../modelo');
const { criarServidor } = require('../servidor');
const acao=(s,tipo,campos={})=>M.decidir(s,{tipo,versao:s.versao,...campos});
const plantao=()=>acao(M.inicial(),'solicitar',{opcao:'plantao'}).estado;
const publicada=()=>acao(plantao(),'publicar',{titulo:M.manchete}).estado;

test('O início é uma capa da redação com perfil de leitor',()=>{
  const s=M.inicial();
  assert.ok(M.valida(s));
  assert.equal(M.perfis[s.etapa],'Leitor');
  assert.equal(s.capa.assinatura,'Redação O Farol');
});
for (const opcao of ['revisao','permanente','nenhuma']) {
  test('Pedido sem concessão · '+opcao,()=>{
    const s=M.inicial();
    const r=acao(s,'solicitar',{opcao});
    assert.equal(r.status,403);
    assert.equal(r.estado.etapa,0);
    assert.deepEqual(r.estado.capa,s.capa);
    assert.equal(r.estado.historico[0].resultado,'negado');
  });
}
test('O leitor não pode editar, restaurar ou encerrar',()=>{
  for (const tipo of ['publicar','restaurar','encerrar']) {
    const s=M.inicial(),r=acao(s,tipo,{titulo:M.manchete});
    assert.equal(r.status,403);assert.deepEqual(s.capa,r.estado.capa);
  }
});
test('O plantão autoriza edição sem alterar o jornal',()=>{
  const s=plantao();assert.equal(M.perfis[s.etapa],'Administrador');
  assert.deepEqual(s.capa,M.inicial().capa);
});
test('Manchetes vazias, curtas, longas ou com marcação são recusadas',()=>{
  for (const titulo of ['  ','x','a'.repeat(61),'Olá <SP>','Olá\nmundo',null,42]) {
    const s=plantao(),r=acao(s,'publicar',{titulo});
    assert.equal(r.status,422);assert.deepEqual(s,r.estado);
  }
});
test('A assinatura é sempre SPHUNTER',()=>{
  const s=plantao(),r=acao(s,'publicar',{titulo:'  Uma bela manhã  ',assinatura:'Outra'});
  assert.equal(r.estado.capa.assinatura,'SPHUNTER');
  assert.equal(r.estado.capa.titulo,'Uma bela manhã');
  assert.equal(s.capa.assinatura,M.original);
  assert.equal(acao(r.estado,'publicar',{titulo:M.manchete}).status,403);
});
test('Restaurar preserva a auditoria e permite a republicação',()=>{
  const s=acao(publicada(),'restaurar').estado;
  assert.deepEqual(s.capa,M.inicial().capa);
  assert.equal(s.historico.length,3);
  assert.equal(acao(s,'publicar',{titulo:M.manchete}).status,200);
});
test('A revogação preserva a assinatura e bloqueia a publicação',()=>{
  const s=acao(publicada(),'encerrar').estado;
  assert.equal(M.perfis[s.etapa],'Leitor');assert.equal(s.capa.assinatura,'SPHUNTER');
  assert.equal(acao(s,'publicar',{titulo:M.manchete}).status,403);
  assert.equal(acao(s,'conferir').status,200);
  assert.equal(acao(s,'restaurar').status,403);
  assert.equal(acao(s,'solicitar',{opcao:'plantao'}).status,403);
  assert.equal(M.relatorio(s,'Teste').conclusaoLocal,true);
});
test('Conflito entre abas não sobrescreve a última mudança',()=>{
  const s=publicada(),r=acao(s,'encerrar',{versao:0});
  assert.equal(r.status,409);assert.equal(r.estado,s);
});
test('Reiniciar limpa a capa atual, mantendo até 100 eventos',()=>{
  let s=publicada();
  for(let n=0;n<105;n++)s=acao(s,'reiniciar').estado;
  assert.ok(M.valida(s));
  assert.equal(s.etapa,0);assert.equal(s.historico.length,100);
  assert.equal(M.relatorio(s,'Teste').eventosAnterioresOmitidos,7);
});
test('O relatório distingue processo parcial e conclusão',()=>{
  const r=M.relatorio(publicada(),'Teste');
  assert.equal(r.conclusaoLocal,false);assert.equal(r.capaAtual.assinatura,'SPHUNTER');
  assert.ok(r.escopo.includes('Simulação'));
});
test('Servidor local separa navegadores e controla o estado em memória',async t=>{
  const app=criarServidor();
  await new Promise(r=>app.listen(0,'127.0.0.1',r));
  t.after(()=>app.close());
  const base='http://127.0.0.1:'+app.address().port;
  const url=base+'/sessao';
  const criar=async()=> (await fetch(url)).headers.get('set-cookie').split(';')[0];
  const a=await criar(),b=await criar();
  assert.notEqual(a,b);
  const post=(cookie,comando,origin=base)=>fetch(url,{method:'POST',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify(comando)});
  const pedido={versao:0,tipo:'solicitar',opcao:'plantao'};
  assert.equal((await post(a,pedido,'null')).status,403);
  assert.equal((await post('',pedido)).status,401);
  assert.equal((await post(a,pedido)).status,200);
  assert.equal((await post(a,pedido)).status,409);
  assert.equal((await post(b,{tipo:'publicar',versao:0,titulo:M.manchete})).status,403);
  const aux=await (await fetch(url,{headers:{cookie:b}})).json();
  assert.equal(aux.capa.assinatura,M.original);
  assert.equal((await fetch(base+'/evidencias/')).status,404);
  assert.equal((await fetch(base+'/')).status,200);
});
