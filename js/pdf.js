/* ============================================================
   GERAÇÃO E COMPARTILHAMENTO DO PDF (jsPDF)
   Depende de: LOGO (logo.js) e de collectData/BRL/toast (app.js)
   ============================================================ */

// Constrói o documento e retorna { doc, filename, blob }. Lança erro se não houver dados.
function buildPDF(){
  const data = collectData();
  if(data.vehicles.length===0){ throw new Error('EMPTY'); }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({unit:'pt', format:'a4'});
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 40;
  const cW = W - M*2;

  // Paleta da identidade Maikon: preto, vermelho e cromado.
  // RED preenche áreas; RED_L é o vermelho aceso da logo, para texto sobre o preto.
  const RED=[213,18,27], RED_L=[255,72,72], CHROME=[230,233,236];
  const WHITE=[255,255,255];
  const BLACK=[11,11,13], DARK=[23,23,27];

  let y=0;

  /* ---- HEADER com LOGO OFICIAL (a logo ja contem nome, slogan e telefone) ---- */
  const logoW = 220;
  const logoH = logoW * LOGO_RATIO;
  const padTop = 16, padBot = 16;
  const bandH = logoH + padTop + padBot;
  doc.setFillColor(...BLACK);
  doc.rect(0,0,W,bandH,'F');
  doc.setFillColor(...RED);
  doc.rect(0,bandH,W,3,'F');

  const logoX = (W - logoW)/2;
  const logoY = padTop;
  try { doc.addImage(LOGO, 'JPEG', logoX, logoY, logoW, logoH); } catch(e){}

  y = bandH + 3 + 18;

  /* ---- TITLE BAR ---- */
  doc.setFillColor(...RED);
  doc.roundedRect(M, y, cW, 26, 3, 3, 'F');
  doc.setFont('times','bold');doc.setTextColor(...WHITE);doc.setFontSize(13);
  doc.setCharSpace(2);doc.text('ORÇAMENTO DE SERVIÇOS', M+12, y+17);doc.setCharSpace(0);
  doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(255,205,205);
  doc.text('Serviços Gerais Realizados', W-M-12, y+17, {align:'right'});
  y+=26;

  /* ---- CLIENT META ---- */
  if(data.cliente||data.fone||data.data||data.obs){
    y+=12;
    const dateFmt = data.data ? new Date(data.data+'T00:00').toLocaleDateString('pt-BR') : '';
    let line1=[];
    if(data.cliente) line1.push(`Cliente: ${data.cliente}`);
    if(data.fone) line1.push(`Tel: ${data.fone}`);
    if(dateFmt) line1.push(`Data: ${dateFmt}`);
    doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(40,40,40);
    if(line1.length){ doc.text(line1.join('     |     '), M+2, y+4); y+=14; }
    if(data.obs){
      doc.setTextColor(90,90,90);doc.setFontSize(8.5);
      const obsLines = doc.splitTextToSize('Obs: '+data.obs, cW-4);
      doc.text(obsLines, M+2, y+3);y += obsLines.length*11;
    }
    y+=4;
  } else { y+=8; }

  /* ---- VEHICLES ---- */
  const rowH=19, headH=22, subH=22;
  function ensureSpace(needed){
    if(y+needed > H-70){ footer(); doc.addPage(); y=50; }
  }
  data.vehicles.forEach((v,vi)=>{
    ensureSpace(headH+rowH+subH);
    doc.setFillColor(...DARK);
    doc.roundedRect(M, y, cW, headH, 2, 2, 'F');
    doc.setFillColor(...RED);
    doc.roundedRect(M+6, y+5, 22, 12, 2, 2, 'F');
    doc.setFont('times','bold');doc.setTextColor(...WHITE);doc.setFontSize(9);
    doc.text(String(vi+1).padStart(2,'0'), M+17, y+13.5, {align:'center'});
    doc.setFont('times','bold');doc.setTextColor(...CHROME);doc.setFontSize(12);
    doc.text(v.name, M+36, y+15);
    y+=headH;
    v.services.forEach((s,si)=>{
      ensureSpace(rowH);
      if(si%2===0){ doc.setFillColor(247,247,247); doc.rect(M, y, cW, rowH, 'F'); }
      doc.setDrawColor(225,225,225);doc.setLineWidth(.4);
      doc.line(M, y+rowH, M+cW, y+rowH);
      doc.setFont('helvetica','normal');doc.setTextColor(45,45,45);doc.setFontSize(9.5);
      const dLines = doc.splitTextToSize(s.d, cW-110);
      doc.text(dLines[0], M+8, y+13);
      if(s.brinde){
        doc.setFont('helvetica','bolditalic');doc.setTextColor(...RED);doc.setFontSize(9.5);
        doc.text('BRINDE', M+cW-8, y+13, {align:'right'});
      } else {
        doc.setFont('helvetica','bold');doc.setTextColor(30,30,30);doc.setFontSize(9.5);
        doc.text('R$ '+BRL.format(s.v), M+cW-8, y+13, {align:'right'});
      }
      y+=rowH;
    });
    ensureSpace(subH);
    doc.setFillColor(...DARK);
    doc.roundedRect(M, y, cW, subH, 2, 2, 'F');
    doc.setFont('helvetica','bold');doc.setTextColor(...RED_L);doc.setFontSize(9);
    doc.setCharSpace(1.5);doc.text('SUBTOTAL', M+10, y+14.5);doc.setCharSpace(0);
    doc.setFont('times','bold');doc.setTextColor(...CHROME);doc.setFontSize(12);
    doc.text('R$ '+BRL.format(v.sub), M+cW-10, y+15, {align:'right'});
    y+=subH+12;
  });

  /* ---- GRAND TOTAL ---- */
  const grand = data.vehicles.reduce((a,v)=>a+v.sub,0);
  ensureSpace(58);
  doc.setFillColor(...DARK);
  doc.roundedRect(M, y, cW, 50, 4, 4, 'F');
  doc.setDrawColor(...RED);doc.setLineWidth(1);
  doc.roundedRect(M, y, cW, 50, 4, 4, 'S');
  doc.setFont('times','bold');doc.setTextColor(...RED_L);doc.setFontSize(11);
  doc.setCharSpace(1);doc.text('VALOR TOTAL — SERVIÇOS GERAIS', M+16, y+22);doc.setCharSpace(0);
  doc.setFont('helvetica','normal');doc.setTextColor(150,146,136);doc.setFontSize(8);
  doc.text('Soma de todos os veículos relacionados', M+16, y+35);
  doc.setFont('times','bold');doc.setTextColor(...CHROME);doc.setFontSize(24);
  doc.text('R$ '+BRL.format(grand), M+cW-16, y+33, {align:'right'});
  y+=50;

  footer();
  function footer(){
    const fy=H-32;
    doc.setDrawColor(...RED);doc.setLineWidth(.5);
    doc.line(M, fy-8, W-M, fy-8);
    doc.setFont('helvetica','normal');doc.setTextColor(110,106,96);doc.setFontSize(8);
    doc.text('Maikon · Funilaria e Pintura de Automóveis · WhatsApp (48) 98824-2500', M, fy);
    // Texto à direita COM espaçamento entre letras: o align:'right' do jsPDF não
    // considera o charSpace e acaba estourando a margem. Por isso medimos a largura
    // (incluindo o espaçamento) e posicionamos manualmente para terminar em W-M.
    doc.setFont('helvetica','bold');doc.setTextColor(...RED);doc.setFontSize(8);
    const qa = 'QUALIDADE & ACABAMENTO', qaS = 1.5;
    doc.setCharSpace(qaS);
    const qaW = doc.getTextWidth(qa) + qaS*(qa.length-1);
    doc.text(qa, W-M-qaW, fy);
    doc.setCharSpace(0);
  }

  // Nome do arquivo sem acentos: NFD separa a letra do acento; removemos tudo que
  // não é ASCII (os acentos viram caracteres > 0x7F) e depois limpamos o resto.
  const safeName = (data.cliente||'orcamento')
    .normalize('NFD').replace(/[^\x00-\x7F]/g,'')
    .replace(/[^\w\s-]/g,'').trim().replace(/\s+/g,'-') || 'orcamento';
  const filename = `Orcamento-Maikon-${safeName}.pdf`;
  const blob = doc.output('blob');
  return { doc, filename, blob };
}

function btnBusy(el, busy){
  if(!el) return;
  el.classList.toggle('busy', busy);
}

/* ---- BAIXAR (download direto) ---- */
function downloadPDF(){
  const btn = document.getElementById('btn-dl');
  let res;
  try { res = buildPDF(); }
  catch(e){ toast(e.message==='EMPTY' ? 'Adicione ao menos um serviço' : 'Erro ao gerar PDF'); return; }
  btnBusy(btn, true);
  try{
    // jsPDF.save cuida do download de forma confiável em desktop e mobile
    res.doc.save(res.filename);
    toast('PDF baixado!');
  }catch(e){
    // fallback manual via blob URL
    try{
      const url = URL.createObjectURL(res.blob);
      const a = document.createElement('a');
      a.href = url; a.download = res.filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url), 4000);
      toast('PDF baixado!');
    }catch(err){
      window.open(URL.createObjectURL(res.blob), '_blank');
    }
  }finally{ btnBusy(btn, false); }
}

/* ---- COMPARTILHAR (Web Share API + fallback) ---- */
async function sharePDF(){
  const btn = document.getElementById('btn-share');
  let res;
  try { res = buildPDF(); }
  catch(e){ toast(e.message==='EMPTY' ? 'Adicione ao menos um serviço' : 'Erro ao gerar PDF'); return; }

  const data = collectData();
  const file = new File([res.blob], res.filename, { type:'application/pdf' });
  const shareData = {
    files:[file],
    title:'Orçamento Maikon Funilaria e Pintura',
    text:`Orçamento Maikon Funilaria e Pintura${data.cliente?(' — '+data.cliente):''}`
  };

  // Suporte a compartilhamento de arquivos (Android/iOS modernos)
  if(navigator.canShare && navigator.canShare({files:[file]})){
    btnBusy(btn, true);
    try{
      await navigator.share(shareData);
      toast('Compartilhado!');
    }catch(err){
      // usuário cancelou -> silêncio; outro erro -> avisa
      if(err && err.name !== 'AbortError') toast('Não foi possível compartilhar');
    }finally{ btnBusy(btn, false); }
    return;
  }

  // Fallback: navegador sem suporte (ex.: desktop) -> baixa o arquivo
  toast('Compartilhamento indisponível — baixando…');
  downloadPDF();
}
