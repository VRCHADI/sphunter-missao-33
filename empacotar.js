'use strict';
// Produz um arquivo autônomo, com fontes e arte incorporadas. Não precisa de rede.
const fs = require('node:fs');
const path = require('node:path');
const ler = arq => fs.readFileSync(path.join(__dirname,arq),'utf8');
const data = (arq,tipo) => 'data:'+tipo+';base64,'+fs.readFileSync(path.join(__dirname,arq)).toString('base64');
const css = ler('estilo.css').replace(/url\('(assets\/fonts\/[\w-]+\.woff2)'\)/g,(_,arq)=>"url('"+data(arq,'font/woff2')+"')");
const licencas=['manrope','source-serif-4','unifrakturmaguntia'].map(n=>ler('assets/fonts/'+n+'-LICENSE.txt')).join('\n');
const pagina=ler('index.html')
 .replace('<link rel="stylesheet" href="estilo.css">',()=>'<style>'+css+'</style>')
 .replace(/<script src="[^"]+" defer><\/script>/g,'')
 .replaceAll('assets/marca.svg',data('assets/marca.svg','image/svg+xml'))
 .replace('assets/paulista.webp',data('assets/paulista.webp','image/webp'))
 .replace('</body>',()=>'<script>'+ler('modelo.js')+'\n'+ler('app.js')+'</script>\n<!-- Licenças das fontes\n'+licencas.replaceAll('--','- -')+'\n-->\n</body>');
const saida=path.resolve(process.argv[2] || 'SPHUNTER-M33.html');
if (fs.existsSync(saida)) throw Error('O destino já existe. Use um nome novo.');
fs.writeFileSync(saida,pagina,{flag:'wx'});
console.log(path.basename(saida)+' criado.');
