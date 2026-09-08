/* ============================================================
   MAIKON FUNILARIA E PINTURA · ORÇAMENTOS — lógica da interface
   Ordem de carregamento: logo.js → pdf.js → app.js (este, por último)
   ============================================================ */

/* ===================== DINHEIRO ===================== */
const BRL = new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});

function parseMoney(str){
  if(!str) return 0;
  if(/brinde/i.test(str)) return 0;
  // Aceita tanto formato BR (1.234,56) quanto ponto como decimal (1234.56),
  // evitando que "1500.50" vire 150050. Regra: o ÚLTIMO separador é o decimal;
  // um único ponto seguido de até 2 dígitos = decimal, senão é separador de milhar.
  let s = String(str).replace(/[^\d.,]/g,'');
  if(!s) return 0;
  const lastComma = s.lastIndexOf(','), lastDot = s.lastIndexOf('.');
  let dec;
  if(lastComma>-1 && lastDot>-1) dec = Math.max(lastComma, lastDot);
  else if(lastComma>-1) dec = lastComma;
  else if(lastDot>-1){
    const after = s.length-lastDot-1, dots = (s.match(/\./g)||[]).length;
    dec = (dots===1 && after<=2) ? lastDot : -1;
  } else dec = -1;
  let n;
  if(dec===-1) n = parseFloat(s.replace(/[.,]/g,''));
  else n = parseFloat(s.slice(0,dec).replace(/[.,]/g,'') + '.' + s.slice(dec+1).replace(/[.,]/g,''));
  return isNaN(n)?0:n;
}
function fmtMoneyInput(input){
  if(input.classList.contains('brinde')) return;
  const v = parseMoney(input.value);
  input.value = v>0 ? BRL.format(v) : '';
  recalc();
}

/* ===================== CONSTRUÇÃO DA UI ===================== */
function serviceRowHTML(){
  return `
  <div class="srv">
    <div class="d"><input type="text" placeholder="Descrição do serviço" oninput="recalc()"></div>
    <div class="p">
      <span class="rs">R$</span>
      <input type="text" inputmode="decimal" placeholder="0,00" class="price-input"
        oninput="recalc()" onblur="fmtMoneyInput(this)" onfocus="unBrinde(this)">
    </div>
    <button class="x" onclick="this.closest('.srv').remove();recalc()">✕</button>
  </div>`;
}
function unBrinde(input){
  if(input.classList.contains('brinde')){
    input.classList.remove('brinde');input.value='';
    input.previousElementSibling.style.display='';
  }
}
// Cria e devolve o elemento de um veículo (com 1 linha de serviço e os botões),
// sem inseri-lo na página — reaproveitado por addVehicle() e por restore().
function buildVehicleEl(){
  const div = document.createElement('div');
  div.className='vehicle';
  div.innerHTML = `
    <div class="vehicle-head">
      <div class="n"></div>
      <input type="text" class="v-name" placeholder="Modelo do veículo">
      <button class="x" onclick="this.closest('.vehicle').remove();renumber();recalc()">✕</button>
    </div>
    <div class="srv-list"></div>
    <div class="subtotal"><span>Subtotal</span><b>R$ 0,00</b></div>
  `;
  const box = div.querySelector('.srv-list');
  box.insertAdjacentHTML('beforeend', serviceRowHTML());
  const btns = document.createElement('div');
  btns.className='srv-btns';
  btns.innerHTML=`
    <button onclick="addServiceRow(this)">+ Serviço</button>
    <button onclick="addBrinde(this)">★ Brinde</button>`;
  box.appendChild(btns);
  return div;
}
function addVehicle(){
  const div = buildVehicleEl();
  document.getElementById('vehicles').appendChild(div);
  renumber();recalc();
  // Rola até o cabeçalho do novo veículo (deixa-o no topo, com folga), em vez de centralizar
  setTimeout(()=>{
    const headEl = div.querySelector('.vehicle-head');
    const top = headEl.getBoundingClientRect().top + window.pageYOffset - 80;
    window.scrollTo({ top, behavior:'smooth' });
    div.querySelector('.v-name').focus({preventScroll:true});
  }, 60);
}
function addServiceRow(btn){
  btn.closest('.srv-btns').insertAdjacentHTML('beforebegin', serviceRowHTML());
  recalc();
}
function setBrinde(input){
  input.classList.add('brinde');input.value='BRINDE';
  input.previousElementSibling.style.display='none';
}
function addBrinde(btn){
  const wrap=btn.closest('.srv-btns');
  wrap.insertAdjacentHTML('beforebegin', serviceRowHTML());
  const row=wrap.previousElementSibling;
  setBrinde(row.querySelector('.price-input'));
  row.querySelector('.d input').focus();
  recalc();
}
function renumber(){
  document.querySelectorAll('.vehicle').forEach((v,i)=>{
    v.querySelector('.n').textContent = String(i+1).padStart(2,'0');
  });
}
function recalc(){
  let grand=0;
  document.querySelectorAll('.vehicle').forEach(v=>{
    let sub=0;
    v.querySelectorAll('.srv').forEach(s=>{
      const pi=s.querySelector('.price-input');
      if(!pi.classList.contains('brinde')) sub += parseMoney(pi.value);
    });
    v.querySelector('.subtotal b').textContent = 'R$ '+BRL.format(sub);
    grand += sub;
  });
  document.getElementById('grand-total').textContent = 'R$ '+BRL.format(grand);
  save();
}

/* ===================== AUTO-SAVE ===================== */
/* Não perde o orçamento ao fechar/recarregar o navegador. */
// A chave mantém o nome antigo de propósito: renomeá-la apagaria o orçamento
// que já está salvo no navegador de quem usa o app.
const STORE_KEY = 'glow_orcamento_v1';
let _saveTimer;
function save(){ clearTimeout(_saveTimer); _saveTimer = setTimeout(doSave, 250); }
function doSave(){
  try{ localStorage.setItem(STORE_KEY, JSON.stringify(snapshot())); }catch(e){}
}
// Captura o estado bruto da tela (inclui linhas em edição), preservando o que o usuário digitou.
function snapshot(){
  const vehicles=[];
  document.querySelectorAll('.vehicle').forEach(v=>{
    const services=[];
    v.querySelectorAll('.srv').forEach(s=>{
      const pi=s.querySelector('.price-input');
      const brinde = pi.classList.contains('brinde');
      services.push({ d:s.querySelector('.d input').value, p:brinde?'':pi.value, brinde });
    });
    vehicles.push({ name:v.querySelector('.v-name').value, services });
  });
  return {
    cliente:document.getElementById('m-cliente').value,
    fone:document.getElementById('m-fone').value,
    data:document.getElementById('m-data').value,
    obs:document.getElementById('m-obs').value,
    vehicles
  };
}
// Restaura o orçamento salvo; se não houver, começa com um veículo em branco.
function restore(){
  let s=null;
  try{ s = JSON.parse(localStorage.getItem(STORE_KEY)||'null'); }catch(e){}
  if(!s || !Array.isArray(s.vehicles) || !s.vehicles.length){ addVehicle(); return; }
  document.getElementById('m-cliente').value = s.cliente||'';
  document.getElementById('m-fone').value = s.fone||'';
  if(s.data) document.getElementById('m-data').value = s.data;
  document.getElementById('m-obs').value = s.obs||'';
  const host = document.getElementById('vehicles');
  s.vehicles.forEach(vd=>{
    const div = buildVehicleEl();
    host.appendChild(div);
    div.querySelector('.v-name').value = vd.name||'';
    const box = div.querySelector('.srv-list');
    box.querySelectorAll('.srv').forEach(r=>r.remove()); // remove a linha padrão
    const btns = box.querySelector('.srv-btns');
    const list = (Array.isArray(vd.services)&&vd.services.length) ? vd.services : [{d:'',p:'',brinde:false}];
    list.forEach(sv=>{
      btns.insertAdjacentHTML('beforebegin', serviceRowHTML());
      const row = btns.previousElementSibling;
      row.querySelector('.d input').value = sv.d||'';
      const pi = row.querySelector('.price-input');
      if(sv.brinde){ setBrinde(pi); }
      else { const val = parseMoney(sv.p); pi.value = val>0 ? BRL.format(val) : ''; }
    });
  });
  renumber(); recalc();
}

/* ===================== DADOS + UTILIDADES ===================== */
// Coleta os dados já validados (descarta linhas/veículos vazios) para gerar o PDF.
function collectData(){
  const vehicles=[];
  document.querySelectorAll('.vehicle').forEach(v=>{
    const name = v.querySelector('.v-name').value.trim() || 'Veículo';
    const services=[];let sub=0;
    v.querySelectorAll('.srv').forEach(s=>{
      const d = s.querySelector('.d input').value.trim();
      const pi = s.querySelector('.price-input');
      const brinde = pi.classList.contains('brinde');
      const val = brinde?0:parseMoney(pi.value);
      if(d || val>0 || brinde){ services.push({d:d||'Serviço', v:val, brinde}); sub+=val; }
    });
    if(services.length) vehicles.push({name, services, sub});
  });
  return {
    cliente:document.getElementById('m-cliente').value.trim(),
    fone:document.getElementById('m-fone').value.trim(),
    data:document.getElementById('m-data').value,
    obs:document.getElementById('m-obs').value.trim(),
    vehicles
  };
}
function toast(msg){
  const t=document.getElementById('toast');
  t.textContent=msg;t.classList.add('show');
  clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2200);
}
function clearAll(){
  if(!confirm('Limpar todo o orçamento?')) return;
  try{ localStorage.removeItem(STORE_KEY); }catch(e){}
  document.getElementById('vehicles').innerHTML='';
  document.getElementById('m-cliente').value='';
  document.getElementById('m-fone').value='';
  document.getElementById('m-obs').value='';
  addVehicle();recalc();toast('Orçamento limpo');
}

/* ===================== TELEFONE + BOTÃO COMPARTILHAR ===================== */
function maskPhone(v){
  const d = String(v).replace(/\D/g,'').slice(0,11);
  if(d.length<=2)  return d.length ? '('+d : '';
  if(d.length<=6)  return '('+d.slice(0,2)+') '+d.slice(2);
  if(d.length<=10) return '('+d.slice(0,2)+') '+d.slice(2,6)+'-'+d.slice(6);
  return '('+d.slice(0,2)+') '+d.slice(2,7)+'-'+d.slice(7);
}
// Ajusta o rótulo do botão compartilhar conforme o suporte do dispositivo
function tuneShareButton(){
  let supported = false;
  try{
    const probe = new File([new Blob(['x'],{type:'application/pdf'})], 'p.pdf', {type:'application/pdf'});
    supported = !!(navigator.canShare && navigator.canShare({files:[probe]}));
  }catch(e){ supported = false; }
  if(!supported){
    const b = document.getElementById('btn-share');
    if(b){
      b.lastChild.textContent = ' Compartilhar';
      b.title = 'Seu dispositivo abrirá o download para compartilhar';
    }
  }
}

/* ===================== INICIALIZAÇÃO (à prova de falhas) ===================== */
// 1) ESSENCIAL: monta a tela. Mesmo que algo falhe, garante ao menos um veículo.
try{ restore(); }catch(e){}
if(!document.querySelector('.vehicle')){ try{ addVehicle(); }catch(e){} }
if(!document.getElementById('m-data').value){
  try{ document.getElementById('m-data').valueAsDate = new Date(); }catch(e){}
}
// 2) OPCIONAL: máscara, auto-save e botão compartilhar. Falha aqui não quebra o app.
try{
  document.getElementById('m-fone').addEventListener('input', function(){
    this.value = maskPhone(this.value);
  });
  ['input','change'].forEach(ev => document.addEventListener(ev, save));
  tuneShareButton();
}catch(e){}
