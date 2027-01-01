'use strict';
// Executar com Playwright e Chrome instalados. Os testes usam apenas arquivos do projeto e loopback.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const { pathToFileURL }=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
const { execFileSync }=require('node:child_process');
const { criarServidor }=require('../servidor');
const pasta=path.resolve(__dirname,'..');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'farol-'));
const unico=path.join(temp,'abrir.html');
execFileSync(process.execPath,[path.join(pasta,'empacotar.js'),unico]);
const salvar=process.env.FAROL_PREVIAS;
const retrato=async (p,nome)=>{
  if(!salvar)return;
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForTimeout(250);
  await p.screenshot({path:path.join(salvar,nome+'.png')});
};
async function fluxo(browser,url,width,height,tipo){
  const erros=[];
  const p=await browser.newPage({viewport:{width,height},acceptDownloads:true,locale:'pt-BR',reducedMotion:'reduce'});
  p.setDefaultTimeout(4800);
  p.on('pageerror',e=>erros.push(e.message));
  await p.route(/^https?:/,route=>{
    const u=new URL(route.request().url());
    if(u.origin===new URL(url).origin&&u.hostname==='127.0.0.1')return route.continue();
    erros.push('Dependência de rede inesperada');return route.abort();
  });
  const botao=nome=>p.locator('[data-acao="'+nome+'"]:visible').first();
  const clicar=async nome=>botao(nome).click();
  const etapa=async titulo=>p.getByRole('heading',{name:titulo,exact:true,level:1}).waitFor();
  const nome=async()=>p.locator('#jornal .assinatura').textContent();
  const cabe=async()=>assert.equal(await p.evaluate(()=>document.body.scrollWidth<=innerWidth),true);
  const baixar=async a=>{
    const [d]=await Promise.all([p.waitForEvent('download'),clicar(a)]);
    assert.equal(await d.failure(),null);
    return fs.readFileSync(await d.path());
  };
  try{
    await p.goto(url);await etapa('Assine a capa');
    await p.evaluate(()=>document.fonts.ready);
    assert.equal(await nome(),'Redação O Farol');
    assert.ok(await p.locator('#jornal .arte').evaluate(el=>el.naturalWidth>1000));
    await cabe();await retrato(p,'inicio-'+width);
    await clicar('guia');await p.keyboard.press('Escape');
    await clicar('ampliar');await p.locator('dialog .jornal').waitFor();
    await p.keyboard.press('Escape');
    await clicar('ler');await p.locator('.corpo').waitFor();await clicar('fechar');
    if(width<=800)await p.locator('#atalho [data-acao="iniciar"]').click();else await clicar('iniciar');
    assert.ok(await botao('solicitar').isDisabled());
    await p.check('input[value=revisao]');await clicar('solicitar');
    await p.getByText('O revisor pode',{exact:false}).waitFor();
    await p.check('input[value=plantao]');await clicar('solicitar');
    await etapa('Edite a capa');
    await p.locator('#titulo').fill('oi');assert.ok(await botao('publicar').isDisabled());
    await p.locator('#titulo').fill('São Paulo liga o rádio ao amanhecer');
    await clicar('ampliar');
    assert.ok((await p.locator('dialog .manchete').textContent()).includes('amanhecer'));
    await p.keyboard.press('Escape');await cabe();
    await clicar('publicar');await etapa('Capa publicada');assert.equal(await nome(),'SPHUNTER');
    await clicar('restaurar');await clicar('sim-restaurar');await etapa('Edite a capa');
    assert.equal(await p.locator('#titulo').inputValue(),'A cidade em outra frequência');
    await clicar('publicar');await etapa('Capa publicada');
    await p.reload();await etapa('Capa publicada');
    await clicar('encerrar');await etapa('Plantão concluído');
    await p.reload();await etapa('Plantão concluído');assert.equal(await nome(),'SPHUNTER');
    await cabe();await retrato(p,'final-'+width);
    await p.locator('nav a[href="#evidencias"]').click();
    await etapa('Evidências locais');await clicar('conferir');
    await p.getByText('Verificado.',{exact:false}).waitFor();
    await cabe();await retrato(p,'evidencias-'+width);
    const arquivo=JSON.parse((await baixar('baixar')).toString());
    assert.equal(arquivo.participante,'SPHUNTER');
    assert.equal(arquivo.perfil,'Leitor');
    assert.equal(arquivo.conclusaoLocal,true);
    assert.equal(arquivo.capaAtual.assinatura,'SPHUNTER');
    assert.equal(arquivo.eventos.length,7);
    if(tipo!=='arquivos') {
      const jpg=await baixar('imagem');assert.equal(jpg.readUInt16BE(0),0xffd8);
      if(salvar && tipo==='servidor') fs.writeFileSync(path.join(salvar,'capa.jpg'),jpg);
    }
    await p.emulateMedia({media:'print'});
    assert.ok(await p.locator('#jornal').isVisible());
    assert.ok(!await p.locator('#evidencias').isVisible());
    await p.emulateMedia({media:'screen'});
    await p.locator('nav a[href="#historico"]').click();
    await etapa('Histórico do plantão');await cabe();
    assert.equal(await p.locator('.registro').count(),7);
    await clicar('redacao');await etapa('Plantão concluído');
    await clicar('reiniciar');await clicar('fechar');await etapa('Plantão concluído');
    await clicar('reiniciar');await clicar('sim-reiniciar');await etapa('Assine a capa');
    assert.equal(await nome(),'Redação O Farol');assert.deepEqual(erros,[]);
    console.log('OK · '+tipo+' · '+width+' × '+height+' · credencial, publicação, restauração, revogação, recarga, exportação e reinício');
  }catch(e){
    if(erros.length)console.error(erros);
    if(salvar)await p.screenshot({path:path.join(salvar,'erro.png')});
    throw e;
  }finally{await p.close();}
}
(async()=>{
  const app=criarServidor();
  const browser=await chromium.launch({channel:process.env.FAROL_BROWSER||'chrome',headless:true});
  try{
    await new Promise(r=>app.listen(0,'127.0.0.1',r));
    const live='http://127.0.0.1:'+app.address().port+'/';
    await fluxo(browser,live,1440,900,'servidor');
    await fluxo(browser,pathToFileURL(unico).href,390,844,'autônomo');
    await fluxo(browser,pathToFileURL(path.join(pasta,'index.html')).href,1280,720,'arquivos');
    await fluxo(browser,live,360,740,'servidor');
    await fluxo(browser,pathToFileURL(unico).href,820,1024,'autônomo');
    console.log('5 fluxos aprovados. Nenhuma requisição externa.');
  }finally{
    app.close();await browser.close();
    fs.unlinkSync(unico);fs.rmdirSync(temp);
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
