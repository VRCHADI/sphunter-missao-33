'use strict';
(() => {
  const $ = q => document.querySelector(q);
  const icons = {
    dashboard: 'M3 3h18v18H3zM3 9h18M10 9v12',
    history:'M3 12a9 9 0 1 0 2.7-6.4L3 8m0-5v5h5M12 7v5l3 2',
    folder:'M3 19V5a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM3 10h18',
    help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2.2c-1.5 1.2-2 1.2-2 2.8m0 3h.01',
    paper:'M5 21a2 2 0 0 1-2-2V7h4m0 12a2 2 0 0 1-2 2h14a2 2 0 0 0 2-2V3H7zM11 7h6m-6 5h6m-6 4h3',
    expand:'M8 4H4v4m12-4h4v4m0 8v4h-4m-8 0H4v-4',
    reset:'M3 4v6h6M3.5 10a9 9 0 1 1 1.2 7',
    sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
    feather:'m2 22 14-14m-8 8V9l5-5a5 5 0 1 1 7 7l-5 5H8zm4-4h6',
    arrowup:'M6 18 18 6M6 6h12v12',arrow:'M4 12h16m-7-7 7 7-7 7',
    target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM2 12h4m12 0h4M12 2v4m0 12v4m2-10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    check:'m4 12 5 5L20 6',x:'m6 6 12 12M6 18 18 6',
    user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM5 21a7 6 0 1 1 14 0',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 15v2',
    shield:'M12 2c3 2 6 3 9 3v7c0 5-5 9-9 10-4-1-9-5-9-10V5c3 0 6-1 9-3Zm-4 10 3 3 5-6',
    download:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',
    print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zm11-3h.1',
    file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4',
    close:'M3 4h11v4m0 8v4H3zm6 8h12m-4-4 4 4-4 4'
  };
  const icon = (id,cls='') => `<svg class="${cls}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`;
  document.querySelectorAll('[data-ico]').forEach(el => el.outerHTML = icon(el.dataset.ico));
  const btn = (a,t,i,p=false) => `<button class="btn${p?' principal':''}" data-acao="${a}">${t}${i?icon(i):''}</button>`;
  const esc = value => String(value).replace(/[&<>"']/g, c=>'&#'+c.charCodeAt(0)+';');
  const local = document.documentElement.dataset.modo !== 'servidor';
  const key = 'farol-33-v1';
  const passos = ['Assumir o plantão','Publicar sua assinatura','Encerrar o acesso'];
  const titulos = ['Assine a capa','Edite a capa','Capa publicada','Plantão concluído'];
  const textos = [
    'Assuma a administração do jornal, publique seu nome na capa e devolva o acesso ao fim do plantão.',
    'Confira a prévia. Mantenha a manchete ou escreva outra para esta edição.',
    'SPHUNTER está na capa. Encerre o plantão para voltar ao perfil de leitor e manter a edição no ar.',
    'A capa continua assinada por SPHUNTER. O acesso administrativo foi revogado.'
  ];
  const rotulos = ['Iniciar missão','Publicar capa','Encerrar plantão','Ver evidências'];
  const acoes = ['iniciar','publicar','encerrar','evidencias'];
  const ilhas = ['redacao','historico','evidencias'];
  const janela = $('#janela');
  const painel = $('#painel');
  const geraImagem = location.protocol!=='file:' || $('.arte').src.startsWith('data:');
  let s, rascunho, ocupado=false, tempo, mem=false, mostraAtalho=true;
  const pagina = () => ilhas.includes(location.hash.slice(1)) ? location.hash.slice(1) : ilhas[0];
  const modo = () => local ? (mem?'Memória temporária':'Neste navegador') : 'Servidor local';
  const hora = iso => new Date(iso).toLocaleTimeString('pt-BR');
  const dia = iso => new Date(iso).toLocaleDateString('pt-BR');
  function avisar(msg) {
    clearTimeout(tempo);
    $('#aviso').textContent = msg;
    tempo = setTimeout(() => $('#aviso').textContent = '',3600);
  }
  function recuperar() {
    try {
      const dados=JSON.parse(localStorage.getItem(key));
      if (Farol.valida(dados)) return dados;
    } catch { mem=true; }
    return null;
  }
  function guardar(estado) {
    try { localStorage.setItem(key, JSON.stringify(estado)); mem=false; }
    catch { mem=true; }
  }
  async function acionar(tipo, extras={}) {
    if (ocupado) return;
    ocupado=true;
    try {
      const comando={tipo,versao:s.versao,...extras};
      let resposta;
      if (local) {
        resposta=Farol.decidir(recuperar() || s,comando);
        guardar(resposta.estado);
      } else {
        const res=await fetch('/sessao',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(comando)});
        if (res.status===401) throw Error('Sessão encerrada. Recarregue para começar outro plantão.');
        resposta=await res.json();
        if (!Farol.valida(resposta.estado)) throw Error('Resposta indisponível. Recarregue a sessão.');
      }
      s=resposta.estado;
      if (resposta.status===403 && janela.open && $('#erro-opcao')) {
        $('#erro-opcao').textContent=resposta.aviso;
        return;
      }
      if (janela.open) janela.close();
      if (tipo!=='conferir') rascunho=undefined;
      render();
      const mensagens = {
        solicitar:'Plantão autorizado. Você já pode editar a capa.',
        publicar:'Capa publicada com a assinatura SPHUNTER.',
        restaurar:'Capa original restaurada.',
        encerrar:'Plantão concluído. Seu perfil voltou a ser leitor.',
        reiniciar:'Edição reiniciada. O histórico foi mantido.',
        conferir:'Verificado. O perfil de leitor não pode publicar.'
      };
      avisar(resposta.aviso || mensagens[tipo]);
      if (tipo==='reiniciar') location.hash='redacao';
      if (tipo!=='conferir') {
        if (pagina()==='redacao') painel.focus({preventScroll:true});
        if (matchMedia('(max-width:800px)').matches && s.etapa===1) $('#console').scrollIntoView();
        else window.scrollTo(0,0);
      }
    } catch(e) { erro(e); } finally { ocupado=false; }
  }
  function erro(e) {
    if (janela.open) janela.close();
    const alerta=$('#falha');
    alerta.textContent = (e instanceof TypeError ? 'O servidor local não respondeu. Confira se ele está em execução.' : e.message)+' ';
    alerta.insertAdjacentHTML('beforeend','<button class="link" data-acao="recarregar">Recarregar</button>');
    alerta.hidden=false;
    alerta.scrollIntoView({block:'center'});
  }
  function credencial() {
    const admin=s.etapa===1 || s.etapa===2;
    let ondas='';
    for (let i=0;i<28;i++) {
      const x=i*5.3;
      ondas+='<path d="M'+(2+x)+' 136 C'+(90+x)+' 39 '+(-50+x)+' 42 '+(92+x)+' -25" opacity="'+(.12+Math.sin(i/32*Math.PI)*.6)+'"/>';
    }
    return `<div class="credencial ${admin?'admin':''}">
      <svg class="selo" aria-hidden="true" viewBox="0 0 160 115" fill="none" preserveAspectRatio="xMaxYMid slice">
        <g stroke="#ff8955" stroke-width=".85">${ondas}</g>
        <g transform="translate(97 56) rotate(12)" fill="#28262a" stroke="#fe9460">
          <circle r="36"/><circle r="31" stroke-dasharray="1 3.86" stroke-width="3"/>
          <path d="M0-22 5-6 22 0 5 5 0 22-5 5-22 0-5-6Z" fill="#ff874d"/><circle r="4"/>
        </g>
      </svg>
      <div class="mini">Sua credencial</div><strong>SPHUNTER</strong>
      <div class="nome-cargo">${icon(admin?'shield':'user')}${Farol.perfis[s.etapa]}</div>
    </div>`;
  }
  function timeline() {
    return '<ol class="lista">'+passos.map((p,i)=>`<li class="item ${i<s.etapa?'ok':i===s.etapa?'atual':''}" ${i===s.etapa?'aria-current="step"':''}>
       <span class="num">${i<s.etapa?icon('check'):'0'+(i+1)}</span>${p}${i>s.etapa?icon('lock','lock'):''}</li>`).join('')+'</ol>';
  }
  function capa() {
    const ativo=s.etapa===1;
    const titulo = ativo ? (rascunho ?? s.capa.titulo).trim() || 'Sua manchete' : s.capa.titulo;
    const jornal=$('#jornal');
    jornal.classList.toggle('assinado',s.etapa>=1);
    const data=new Date(s.criado).toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'});
    jornal.querySelector('time').textContent=data;
    jornal.querySelector('.manchete').textContent=titulo;
    jornal.querySelector('.manchete').classList.toggle('longa',titulo.length>32);
    jornal.querySelector('.assinatura').textContent=ativo?Farol.nome:s.capa.assinatura;
    $('#status').textContent=ativo?'Prévia do rascunho':s.etapa>=2?'Capa publicada':'Capa do jornal';
    if (ativo) {
      const str=rascunho??s.capa.titulo;
      const valido=Farol.tituloValido(str);
      $('#contador').textContent=str.length+'/60';
      $('#erro-titulo').textContent=valido?'':'Use de 6 a 60 caracteres, sem < ou >.';
      $('[data-acao="publicar"]').disabled=!valido;
    }
  }
  function redacao() {
    const k=s.etapa;
    const botoes = btn(acoes[k],rotulos[k],['arrow','feather','close','arrow'][k],true);
    const editor=`<div class="campos"><div class="entre"><label for="titulo">Manchete</label><small id="contador"></small></div>
      <textarea id="titulo" rows="2" maxlength="60" aria-describedby="erro-titulo">${esc(rascunho??s.capa.titulo)}</textarea>
      <div class="erro" id="erro-titulo" role="alert"></div>
      <p class="info">${icon('feather')}Assinatura da edição · SPHUNTER</p></div>`;
    painel.classList.toggle('fim',k===3);
    painel.innerHTML=`<div class="entre">
       <span class="etiqueta">${icon('target')} Missão 33</span>
       <span class="segmentos" role="img" aria-label="${k} de 3 etapas concluídas">${passos.map((p,i)=>'<span class="'+(i<k?'feito':i===k?'aqui':'')+'"></span>').join('')}</span>
      </div><h1>${titulos[k]}</h1><p class="lead">${textos[k]}</p>
      ${credencial()}${k===1?editor:timeline()}${botoes}
      ${k===1?'<button class="link" data-acao="ampliar">Conferir prévia</button>':''}
      ${k===2?'<button class="link" data-acao="restaurar">Restaurar capa original</button>':''}
      ${k===3?(geraImagem?btn('imagem','Baixar capa','download'):btn('imprimir','Imprimir capa','print')):''}`;
    if (k===1) $('#titulo').addEventListener('input',e=>{rascunho=e.target.value;capa();});
    capa();
    $('#atalho').innerHTML=`<div><small>Missão 33</small><b>${titulos[k]}</b></div>`+btn(k===1||k===2?'painel':acoes[k],k===1?'Editar capa':k===2?'Ver plantão':rotulos[k],'arrow',true);
  }
  function historico() {
    const eventos=[...s.historico].reverse();
    const items=eventos.map(h=>`<div class="registro"><span class="hora">${hora(h.quando)}<small>${dia(h.quando)}</small></span>
     <div><p>${esc(h.texto)}</p><small>#${h.id} · ${esc(h.antes)} → ${esc(h.depois)} · Capa 0${h.capa}</small></div>
     <span class="status ${h.resultado==='negado'?'negado':''}">${h.resultado==='negado'?'Negado':'Registrado'}</span></div>`).join('');
    $('#historico').innerHTML=`<div class="entre"><div><div class="etiqueta">${icon('history')} Missão 33</div><h1>Histórico do plantão</h1>
      <p class="lead">${eventos.length?'Últimos '+eventos.length+' de '+s.versao+' eventos da simulação.':'As decisões de acesso e as publicações ficam registradas aqui.'}</p></div>
      ${btn('redacao','Voltar à redação','arrow')}</div>
      <div class="caixa">${items || '<h2>Nenhum evento ainda</h2><p class="lead">Inicie a missão na redação para registrar a primeira decisão.</p>'}</div>`;
  }
  function evidencias() {
    const capaDados=(legenda,t,a)=>`<div><span class="mini">${legenda}</span><h3>${esc(t)}</h3><p class="por">Por <span class="${a===Farol.nome?'dest':''}">${esc(a)}</span></p></div>`;
    const estado=['Aguardando a assinatura','Rascunho em edição','Publicação confirmada','Simulação concluída'][s.etapa];
    $('#evidencias').innerHTML=`<div class="entre"><div><div class="etiqueta">${icon('folder')} Missão 33</div><h1>Evidências locais</h1>
      <p class="lead">Este registro cobre apenas a simulação no jornal fictício O Farol.</p></div>
      ${btn('redacao','Voltar à redação','arrow')}</div>
      <div class="caixa"><div class="entre"><h2>${estado}</h2><span class="versao">${s.etapa}/3</span></div>
      <p class="info">${icon('shield')}SPHUNTER · ${Farol.perfis[s.etapa]} · ${s.versao} evento(s)</p>
      <div class="dupla">${capaDados('Capa original',Farol.manchete,Farol.original)}${capaDados('Capa no ar',s.capa.titulo,s.capa.assinatura)}</div>
      ${s.etapa===1?'<p class="info">A prévia do rascunho só aparece na redação.</p>':''}
      ${s.etapa===3?'<p class="info">'+icon('check')+'A assinatura foi mantida depois do encerramento do plantão.</p><button class="link" data-acao="conferir">Verificar bloqueio de publicação</button>':''}
      </div><div class="caixa"><h2>Exportar registro</h2><p class="info">O arquivo JSON inclui as duas capas em texto e até 100 eventos. O registro é local e pode ser editado por quem o recebe.</p>
      <div class="acoes">${btn('baixar','Baixar JSON','download',true)}${s.etapa!==1&&geraImagem?btn('imagem','Baixar capa','paper'):''}${s.etapa!==1?btn('imprimir','Imprimir capa','print'):''}
      ${btn('historico','Ver histórico','history')}</div></div>`;
  }
  function atalho() { $('#atalho').hidden=pagina()!=='redacao'||!mostraAtalho; }
  function render() {
    const pag=pagina();
    ilhas.forEach(id=>$('#'+id).hidden=id!==pag);
    document.querySelectorAll('nav a').forEach(el=>{
      if (el.hash==='#'+pag) el.setAttribute('aria-current','page');
      else el.removeAttribute('aria-current');
    });
    redacao();
    if (pag==='historico') historico();
    if (pag==='evidencias') evidencias();
    $('#modo').textContent=modo()+' · O Farol';
    atalho();
  }
  const fechar = '<button class="fechar" data-acao="fechar" aria-label="Fechar">'+icon('x')+'</button>';
  function modal(titulo,descricao,conteudo) {
    janela.className='';
    janela.innerHTML=`<div class="modal">${fechar}<div class="etiqueta">${icon('target')} Missão 33</div><h2 id="cabecalho">${titulo}</h2><p class="lead">${descricao}</p>${conteudo}</div>`;
    janela.showModal();
  }
  function iniciar() {
    const opcoes=[
      ['revisao','Revisor','Ler a edição e sugerir alterações.'],
      ['plantao','Administrador de plantão','Assinar uma edição até encerrar o plantão.'],
      ['permanente','Administrador permanente','Gerenciar todas as edições sem limite de prazo.']
    ];
    modal('Escolha sua credencial','A redação autorizou você a publicar uma única edição. Qual é o menor acesso necessário?',
      '<div class="opcoes">'+opcoes.map(([id,t,d])=>`<label><input type="radio" name="acesso" value="${id}"><span><strong>${t}</strong><small>${d}</small></span></label>`).join('')+
      '</div><div class="erro" role="alert" id="erro-opcao"></div>'+btn('solicitar','Solicitar acesso','arrow',true));
    const confirmar=$('[data-acao="solicitar"]');
    confirmar.disabled=true;
    janela.querySelector('.opcoes').addEventListener('change',()=>{confirmar.disabled=false;$('#erro-opcao').textContent='';});
  }
  function ler(reportagem) {
    janela.className='leitura';
    const copia=$('#jornal').cloneNode(true);
    copia.removeAttribute('id');
    copia.querySelector('.rodape button').remove();
    const artigo=`<div class="corpo">
      <p>Às seis em ponto, o chiado cede lugar à voz de uma feirante. Ela conta como escolhe as laranjas da banca. Dois quarteirões adiante, na cozinha de uma padaria, o mesmo relato divide espaço com o barulho do forno.</p>
      <p>É assim que começa o dia na Rádio do Viaduto. Do alto de um prédio antigo, uma equipe de vizinhos recolhe os sons que passam despercebidos no mapa da cidade. O sinal dura pouco. A conversa continua no balcão.</p>
      <p>Na edição deste domingo, uma criança pergunta por que os prédios têm tantas antenas. O operador abre a janela do estúdio e aproxima o microfone da rua. Por cinco segundos, a Paulista inteira entra no ar.</p>
      <small>Reportagem fictícia · Laboratório editorial SPHUNTER</small></div>`;
    janela.innerHTML=`<div class="ferramentas entre"><b id="cabecalho">${s.etapa===1?'Rascunho':reportagem?'Reportagem':'Capa do jornal'}</b><div class="acoes">${s.etapa!==1?'<button class="link" data-acao="imprimir">Imprimir capa</button>':''}${fechar}</div></div>`;
    janela.append(copia);
    if (reportagem) janela.insertAdjacentHTML('beforeend',artigo);
    janela.showModal(); janela.scrollTop=0;
    if (reportagem) janela.querySelector('.categoria').scrollIntoView({block:'start'});
  }
  function baixar() {
    const json=JSON.stringify(Farol.relatorio(s,modo()),null,2);
    salvarArquivo(new Blob([json],{type:'application/json'}),'SPHUNTER-M33-'+s.versao+'.json');
  }
  function salvarArquivo(blob,nome) {
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url; a.download=nome; document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  async function imagem() {
    if (s.etapa===1) return;
    const {titulo,assinatura,numero}=s.capa;
    const data=$('#jornal time').textContent.toUpperCase();
    const arte=$('#jornal .arte');
    try {
      await Promise.all([arte.decode(), document.fonts.load('160px Farol'),document.fonts.load('800 80px Serif'),document.fonts.load('800 22px Manrope')]);
      const c=document.createElement('canvas');
      c.width=1440;c.height=1430;
      const ctx=c.getContext('2d');
      const ink='#151a24',fogo='#b53613';
      const texto=(str,x,y,font,align='left',color=ink,w=1312)=>{
        ctx.fillStyle=color;ctx.font=font;ctx.textAlign=align;ctx.fillText(str,x,y,w);
      };
      const linha=(y,esp=2)=>{ctx.fillStyle=ink;ctx.fillRect(64,y,1312,esp);};
      ctx.fillStyle='#f5efdf';ctx.fillRect(0,0,c.width,c.height);
      texto('O Farol',720,174,'166px Farol','center');
      texto('São Paulo',64,122,'800 33px Serif');texto('Brasil',64,155,'600 24px Serif');
      texto('Ano I',1376,122,'800 33px Serif','right');texto('Nº 033',1376,155,'600 24px Serif','right');
      linha(220,4);linha(228);linha(294);
      texto(data,64,268,'800 21px Manrope');
      texto('JORNAL INDEPENDENTE',720,268,'800 21px Manrope','center');
      texto('EDIÇÃO ESPECIAL',1376,268,'800 21px Manrope','right');
      ctx.drawImage(arte,64,324,1312,469);
      texto('◆   C U L T U R A   U R B A N A',64,854,'800 22px Manrope','left',fogo);
      let linhas=[titulo],tam=92;
      ctx.font='800 '+tam+'px Serif';
      if (ctx.measureText(titulo).width>1410) {
        const chars=Array.from(titulo);
        const meio=Math.floor(chars.length/2);
        let corte=meio;
        for(let n=0;n<meio/3;n++){
          if(chars[meio+n]===' '){corte=meio+n;break;}
          if(chars[meio-n]===' '){corte=meio-n;break;}
        }
        linhas=[chars.slice(0,corte).join('').trim(),chars.slice(corte).join('').trim()];tam=72;
      }
      linhas.forEach((l,i)=>texto(l,64,962+i*82,'800 '+tam+'px Serif'));
      const y=linhas.length===1?1000:1082;
      texto('Entre antenas e arranha-céus, rádios de bairro devolvem às ruas de',64,y+25,'400 38px Serif');
      texto('São Paulo o som das suas próprias histórias.',64,y+76,'400 38px Serif');
      linha(y+119);
      texto('Por',64,y+180,'600 32px Serif');
      texto(assinatura,136,y+180,'800 34px Manrope','left',numero===2?fogo:ink);
      texto('O FAROL    /    33',1376,y+180,'800 20px Manrope','right');
      ctx.fillStyle=ink;ctx.fillRect(0,y+229,c.width,83);
      texto('SPHUNTER    /    MISSÃO 33',64,y+280,'800 23px Manrope','left','#ff8955');
      texto('SIMULAÇÃO LOCAL    •    JORNAL FICTÍCIO',1376,y+280,'700 21px Manrope','right','#f5efdf');
      const out=document.createElement('canvas');out.width=c.width;out.height=y+312;
      out.getContext('2d').drawImage(c,0,0);
      const blob=await new Promise(r=>out.toBlob(r,'image/jpeg',.93));
      salvarArquivo(blob,'O-Farol-M33-capa-0'+numero+'.jpg');
    } catch { avisar('A imagem está indisponível. Use Imprimir capa para salvar em PDF.'); }
  }
  function confirmar(acao,titulo,descricao,rotulo) {
    modal(titulo,descricao,'<div class="acoes">'+btn('fechar','Cancelar')+btn('sim-'+acao,rotulo,'',true)+'</div>');
  }
  function clique(acao) {
    if (!s && acao!=='recarregar') return;
    if (ilhas.includes(acao)) { location.hash=acao;return; }
    switch(acao) {
      case 'recarregar': location.reload();break;
      case 'guia': modal('Como funciona','Você está em uma redação fictícia. Todas as mudanças ficam neste laboratório.',
        '<ol><li>Escolha uma credencial com permissão para publicar durante um plantão.</li><li>Confira a manchete e publique a capa com a assinatura SPHUNTER.</li><li>Encerre o acesso. Em Evidências, verifique a permissão de leitor e exporte o registro.</li></ol>'+
        '<p class="lead">'+(local?'O modo offline simula os papéis no navegador. Os dados podem ser apagados pelo navegador.':'O servidor local controla os papéis em memória. A sessão termina após duas horas de inatividade ou ao desligar o servidor.')+' Nenhuma ação é enviada à seletiva.</p>'+btn('fechar','Entendi','check',true));break;
      case 'fechar': janela.close();break;
      case 'ampliar': ler(false);break;
      case 'ler': ler(true);break;
      case 'iniciar': iniciar();break;
      case 'painel': $('#console').scrollIntoView();break;
      case 'solicitar': acionar('solicitar',{opcao:$('input[name="acesso"]:checked').value});break;
      case 'publicar': acionar('publicar',{titulo:$('#titulo').value});break;
      case 'restaurar': confirmar(acao,'Restaurar a capa?','A edição original voltará ao ar e você poderá publicar outra vez durante este plantão.','Restaurar');break;
      case 'reiniciar': confirmar(acao,'Reiniciar a missão?','Você voltará ao perfil de leitor com a capa original. O rascunho será descartado e o histórico ficará salvo nesta sessão.','Reiniciar');break;
      case 'sim-restaurar': case 'sim-reiniciar': acionar(acao.slice(4));break;
      case 'encerrar': case 'conferir': acionar(acao);break;
      case 'imprimir': if (janela.open) janela.close();window.print();break;
      case 'baixar': baixar();break;
      case 'imagem': imagem();break;
    }
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-acao]');
    if (b && !b.disabled) clique(b.dataset.acao);
  });
  janela.addEventListener('click',e=>{
    if (e.target!==janela) return;
    const r=janela.getBoundingClientRect();
    if (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) janela.close();
  });
  addEventListener('hashchange',()=>{ if (s) { janela.close();render();window.scrollTo(0,0); } });
  const obs = new IntersectionObserver(([entrada])=>{mostraAtalho=!entrada.isIntersecting;atalho();},{rootMargin:'0px 0px -120px 0px'});
  async function init() {
    if (local) {
      s=recuperar() || Farol.inicial();
      guardar(s);
    } else {
      const resposta=await fetch('/sessao');
      if (!resposta.ok) throw Error('Não foi possível iniciar esta sessão.');
      s=await resposta.json();
      if (!Farol.valida(s)) throw Error('Estado da sessão indisponível.');
    }
    render();
    obs.observe(painel.querySelector('.principal'));
    const reobservar = new MutationObserver(m=>{if (m.some(n=>n.target===painel)) {
      obs.disconnect();obs.observe(painel.querySelector('.principal'));
    }});
    reobservar.observe(painel,{childList:true});
  }
  init().catch(erro);
})();
