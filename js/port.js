const tips={
 'littleroot-town':'Use o teclado de toque para nomear e o botão ? em OPTIONS para consultar cada ajuste.',
 'route-101':'Com WILD POKEMON em TIMED, os encontros podem mudar conforme o horário. A Pokédex do guia usa a tabela do GBA.',
 'granite-cave':'A caverna foi revisada em 3D. O roteiro indica a ordem das escadas do original.',
 'route-121':'A Safari Zone recebeu controles na tela inferior.',
 'fortree-gym':'Depois de liberar Fly, escolha uma cidade visitada no mapa inferior e toque em FLY.',
 'league-gates':'O atalho REMOTE PC não funciona durante a Elite Four. Organize as boxes antes de entrar.'
}
export function portHint(game,version,id){
 return game==='emerald'&&version==='0.6.0'&&tips[id]?'<aside class="panel note"><strong>Emerald3DS · 0.6.0</strong><p>'+tips[id]+'</p></aside>':''
}
export function portPage({data}){
 const v=data.settings.port||'gba'
 return `<div class="reader"><h1>Emerald3DS</h1>
 <p>Confira a versão no pacote instalado e o identificador da build na tela de título. O navegador não lê o console.</p>
 <label>Versão instalada <select id="port">${[['gba','Emerald · GBA'],['0.6.0','Beta 0.6.0'],['0.5.0','Beta 0.5.0'],['other','Outra / não sei']].map(([id,t])=>'<option value="'+id+'" '+(id===v?'selected':'')+'>'+t+'</option>').join('')}</select></label>
 <p>${v==='0.6.0'?'Notas contextuais ativadas no guia de Emerald.':v==='0.5.0'?'A 0.5.0 inclui interiores em voxel. Para migrar para a 0.6.0, regenere o pacote de dados. Só trocar o executável não basta.':'Notas contextuais desligadas. Selecione a versão para identificar os recursos compatíveis.'}</p>
 <h2>Referência · Beta 0.6.0</h2>
 <p>Versão mais recente verificada nas publicações oficiais. Estas instruções não presumem compatibilidade com outras builds.</p>
 <h3>Menus e atalhos</h3><p>Abra OPTION no menu principal. As abas GENERAL, 3D, WORLD e GAME reúnem os ajustes. Toque no ? de cada opção para ler a explicação. A tela inferior tem teclado e acesso à equipe, à Bag e ao mapa.</p>
 <p>Ative REMOTE PC para usar X e depois R fora dos desafios de Liga e Battle Frontier. A opção começa desligada. Para voar, selecione um destino liberado e toque em FLY. Toque no ícone do Pokémon para trocá-lo.</p>
 <h3>Experiência e combate</h3><p>EXP SHARE BALANCED divide a experiência entre os participantes e distribui metade entre os demais. TMs reutilizáveis, corrida em interiores, aviso de Repel e divisão física/especial são opcionais. O PokéGuide calcula a regra original de Emerald.</p>
 <h3>Relógio e mundo 3D</h3><p>Use CLOCK SPEED em 1X para acompanhar o relógio normal. Em 60X, um dia visual dura 24 minutos e afeta Berries. WILD CHASE permite perseguições quando os selvagens são visíveis. ENHANCED FLYING oferece OFF, CLOUDS e FULL.</p>
 <details class="panel field"><summary>Revelar missões adicionais e lendários</summary><p>Na 0.6.0 há eventos de Jirachi e Deoxys ligados a Meteor Falls, Celebi além de Victory Road e Mew ligado ao Abandoned Ship. Eon Ticket e Mystic Ticket também participam de eventos. São conteúdos separados da campanha de GBA.</p></details>
 <a class="green" href="https://github.com/ZallaxDev/emerald-3ds/releases" target="_blank" rel="noopener noreferrer">Versões oficiais ↗</a> · <a class="green" href="https://emerald-3ds.com/" target="_blank" rel="noopener noreferrer">Instalação ↗</a></div>`
}
