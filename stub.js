// Só para teste local: imita o professor, a voz e o microfone do claude.ai.
(() => {
  let n = 0;
  const replies = [
    {reply:"Hi! Today we learn numbers. How old are you?", reply_pt:"Oi! Hoje vamos aprender números. Quantos anos você tem?", explain_pt:"Hoje vamos aprender a dizer a idade. Em inglês usamos o verbo to be.", correction:null, vocab:[{term:"how old", meaning:"quantos anos"}], level_suggestion:null, block_done:false, step:1},
    {reply:"Good try! Say: I'm thirty years old.", reply_pt:"Boa tentativa! Diga: eu tenho trinta anos.", explain_pt:"Para idade não usamos have. Usamos I am.", correction:{original:"I have 30 years", corrected:"I'm 30 years old.", explanation:"Para dizer a idade usamos to be.", type:"be"}, vocab:[], level_suggestion:null, block_done:false, step:2},
    {reply:"Perfect! Now the final check. What's your phone number?", reply_pt:"Perfeito! Agora o teste final.", explain_pt:null, correction:{original:"in the 7", corrected:"I wake up at 7.", explanation:"Para horas usamos at.", type:"prep"}, vocab:[], level_suggestion:null, block_done:false, step:5},
    {reply:"Excellent! You finished this block.", reply_pt:"Excelente! Você terminou este bloco.", explain_pt:"Parabéns, bloco concluído!", correction:null, vocab:[], level_suggestion:null, block_done:true, step:5}
  ];
  const sample = async () => { await new Promise(r => setTimeout(r, 300)); return {text:''}; };
  sample.json = async () => { await new Promise(r => setTimeout(r, 300)); return replies[Math.min(n++, replies.length - 1)]; };
  sample.limits = async () => ({});
  const tts = {speak:async () => {}, stop(){}, onState(){}};
  const L = {p:[], f:[], s:[]};
  window.__heard = "my name is Ana";
  const dict = {
    onPartial(f){ L.p.push(f); }, onFinal(f){ L.f.push(f); }, onState(f){ L.s.push(f); },
    async start(){ L.s.forEach(f => f({state:'listening'})); setTimeout(() => { L.p.forEach(f => f({text:window.__heard})); L.f.forEach(f => f({text:window.__heard})); }, 300); },
    async stop(){ L.s.forEach(f => f({state:'idle'})); }
  };
  const caps = {sample, tts, dictation:location.search.includes('nodict') ? null : dict};
  window.claude = {use:async name => caps[name] || null};
})();
