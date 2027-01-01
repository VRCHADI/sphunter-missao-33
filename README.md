# O Farol  ·  SPHUNTER  /  Missão 33

**Uma edição. Uma assinatura. Um acesso com hora para acabar.**

Você assume um plantão em um jornal fictício de São Paulo. A meta local é publicar uma capa com a assinatura **SPHUNTER**, devolver a administração e conferir que o texto continua no ar quando o acesso volta a ser de leitor.

![Capa do jornal e painel do plantão encerrado com a assinatura SPHUNTER](evidencias/plantao.jpg)

## Como abrir

Baixe o ZIP, extraia a pasta e abra **index.html** no Chrome ou Edge. A ilustração, as fontes e o aplicativo acompanham o projeto e funcionam offline.

Para guardar tudo em um único HTML com a opção de baixar a capa como imagem, execute `node empacotar.js`. Abra o arquivo `SPHUNTER-M33.html` gerado. A impressão também permite salvar em PDF. O empacotador preserva arquivos existentes e aceita outro caminho como primeiro argumento.

### Com controle das permissões no servidor

Na pasta do projeto, execute `node servidor.js` com Node.js 20 ou superior. Abra [a redação local](http://127.0.0.1:3033). Use Ctrl+C para encerrar. O servidor usa apenas módulos do Node.js e aceita conexões somente em loopback.

## Faça o plantão em um minuto

1. Clique em **Iniciar missão**. A redação aprovou uma única edição. Escolha **Administrador de plantão** e solicite o acesso. As outras duas opções mostram por que a permissão seria insuficiente ou excessiva.
2. Confira a prévia. Edite a manchete ou mantenha a original. Clique em **Publicar capa** e veja a assinatura **SPHUNTER**. Se quiser refazer o texto, use **Restaurar capa original** antes de encerrar.
3. Clique em **Encerrar plantão**. A credencial volta a mostrar **Leitor** e a assinatura permanece.
4. Em **Evidências**, compare as versões, escolha **Verificar bloqueio de publicação** e consulte o evento em **Histórico**. Exporte o JSON antes de encerrar a sessão. A versão de arquivo único e o servidor também exportam a capa em JPG.

## O que a simulação demonstra

| Etapa | Papel | Resultado |
| --- | --- | --- |
| Início | Leitor | Pode ler a reportagem e pedir uma credencial de treino. |
| Plantão | Administrador | Pode preparar e publicar a edição do exercício. |
| Publicação | Administrador | Pode restaurar a capa ou encerrar o plantão. |
| Encerramento | Leitor | A publicação é bloqueada. A assinatura continua na capa. |

A aplicação simula uma concessão explícita de perfil para fins didáticos. Não há contas reais nem autenticação de produção. O modo offline guarda o progresso no navegador quando disponível e permite modificar o estado local. No modo servidor, a regra de permissão roda no processo Node, com sessões por navegador mantidas em memória por até duas horas de inatividade. Fechar o processo encerra as sessões. Alterações com versão desatualizada são recusadas.

**Reiniciar** restaura a capa padrão e mantém os registros da sessão. O histórico conserva os 100 eventos mais recentes. A exportação registra quantos anteriores ficaram de fora. Os arquivos locais podem ser editados e servem como registros demonstrativos.

Esta é uma experiência independente. Ela não acessa o site externo da seletiva, não comprova administração desse site e não atribui pontos oficiais.

## Testes e créditos

- `node --test testes/regras.test.js` executa os testes das regras e do servidor sem instalar pacotes.
- `node testes/interface.js` exige Playwright e Chrome disponíveis para testar a interface. Para testar no Edge, use a variável de ambiente `FAROL_BROWSER=msedge`.
- [Execução das regras](evidencias/regras.txt) · [Testes no navegador](evidencias/interface.txt) · [Arte e licenças](ARTE.md)

**SPHUNTER** · Laboratório editorial local
