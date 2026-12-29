// Página pública de Pinturas Alan
{
const D='disponible',arte=typeof Arte==='undefined'?null:Arte;
let OBRAS=[],cur,sel,pinta,auto=true,listo=false;
const api=async(ruta,op={})=>{const r=await fetch(PA_URL+'/rest/v1/'+ruta,{...op,headers:{apikey:PA_KEY,'Content-Type':'application/json'}}),j=await r.json().catch(()=>null);if(!r.ok)throw Object.assign(new Error(j?.message||'Error'),{code:j?.code});return j};
const find=id=>OBRAS.find(o=>o.id===id);
const st=s=>`<span class="st ${ESTADO[s]}">${ESTADO[s]}</span>`;

function pick(id){const w=find(id);if(!w)return;for(const a of $('names').children)a.classList.toggle('on',a.dataset.n===id);
 if(sel!==id){sel=id;pinta?pinta(foto(w.foto),foto(w.mini||w.foto)):$('pImg').src=foto(w.foto)}
 $('pImg').alt=w.titulo;$('pCap').textContent=[tec(w),medidas(w),money(w.precio)].filter(Boolean).join(', ')}
function portada(){const V=OBRAS.filter(w=>w.estado===D),pos=['--w:21%;--x:4%;--y:14%;--mw:44%;--mx:4%;--my:3%','--w:13%;--x:80%;--y:7%;--mw:25%;--mx:66%;--my:2%','--w:19%;--x:77%;--y:64%;--mw:42%;--mx:54%;--my:80%','--w:15%;--x:10%;--y:66%;--mw:32%;--mx:6%;--my:79%'];
 const F=V.length>3?V:OBRAS;
 $('float').innerHTML=F.slice(0,4).map((w,i)=>`<a href="#obra-${esc(w.id)}" style="${pos[i]};--d:${-i*2.3}s"><img crossorigin="anonymous" src="${esc(foto(w.mini||w.foto))}" alt="${esc(w.titulo)}"></a>`).join('');
 $('secPick').hidden=!V.length;$('names').innerHTML=V.slice(0,6).map(w=>`<a href="#obra-${esc(w.id)}" data-n="${esc(w.id)}">${esc(w.titulo)}</a>`).join('');
 if(V[0])pick(V[Math.min(2,V.length-1)].id);
 const T=[...new Set(OBRAS.map(o=>o.tecnica).filter(Boolean))];$('ft').innerHTML='<option value="">Todas</option>'+T.map(k=>`<option>${esc(k)}</option>`).join('')}
function grid(){const q=$('fq').value.trim().toLowerCase(),z=$('fs').value,o=$('fo').value;
 const L=OBRAS.filter(w=>{const m=Math.max(w.ancho_cm,w.alto_cm);return(!q||[w.titulo,w.descripcion,w.tema,w.estilo,w.serie].join(' ').toLowerCase().includes(q))&&(!$('ft').value||w.tecnica===$('ft').value)&&(!z||m>0&&(z==='c'?m<=60:z==='m'?m>60&&m<=90:m>90))&&(!$('fd').value||w.estado===D)});
 if(o!=='n')L.sort((a,b)=>a.precio==null||b.precio==null?(a.precio==null)-(b.precio==null):o==='a'?a.precio-b.precio:b.precio-a.precio);
 $('grid').innerHTML=L.map(w=>`<a class="work" href="#obra-${esc(w.id)}"><span class="im"><img loading="lazy" crossorigin="anonymous" src="${esc(foto(w.mini||w.foto))}" alt="${esc(w.titulo)}" ${medidas(w)?`style="aspect-ratio:${+w.ancho_cm}/${+w.alto_cm};object-fit:cover"`:''}></span><h3>${esc(w.titulo)}</h3>${w.estado===D?`<p class="price">${money(w.precio)}</p>`:''}<div class="tags">${w.muestra?'<span class="muestra">Muestra</span>':''}${w.estado===D?'':`<span class="${ESTADO[w.estado]}">${ESTADO[w.estado]}</span>`}${tec(w)?`<span>${esc(tec(w))}</span>`:''}${medidas(w)?`<span>${esc(medidas(w))}</span>`:''}${w.anio?`<span>${esc(w.anio)}</span>`:''}</div></a>`).join('')||`<p class="vacio">${OBRAS.length?'Ninguna obra coincide. Prueba con otros filtros.':'Muy pronto habrá obras aquí.'}</p>`}
function ficha(w){cur=w;$('dImg').src=foto(w.foto);$('dImg').alt=w.titulo;$('rImg').src=foto(w.mini||w.foto);$('rImg').alt='La pintura colgada sobre un sofá';
 const an=+w.ancho_cm,al=+w.alto_cm;$('rImg').style.width=an/3+'%';$('rImg').style.top=Math.max(al/4+3,32)+'%';const sin=!medidas(w)||an>280||al>150;document.querySelector('.room').hidden=sin;document.querySelector('.room').nextElementSibling.hidden=sin;
 const F=[w.foto,...w.detalles];$('dF').hidden=F.length<2;$('dF').innerHTML=F.map((f,i)=>`<button aria-pressed="${!i}" aria-label="Foto ${i+1}" data-f="${esc(f)}"><img src="${esc(foto(f))}" alt=""></button>`).join('');
 $('dT').textContent=w.titulo;$('dP').textContent=money(w.precio);$('dS').innerHTML=st(w.estado);$('dX').textContent=w.descripcion;
 $('dD').innerHTML=[['Técnica',tec(w)],['Medidas',medidas(w)],['Año',w.anio],['Estilo',w.estilo],['Tema',w.tema],['Serie',w.serie],['Pieza','Original, única'],['Incluye',[w.firmada&&'firma de Alan',w.certificado&&'certificado de autenticidad',w.enmarcada&&'marco',w.lista_colgar&&'lista para colgar'].filter(Boolean).join(', ')]].filter(r=>r[1]).map(r=>`<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('');
 const ok=w.estado===D&&!w.muestra;$('fP').hidden=!ok;$('no').hidden=ok;$('ok').hidden=true;fail('pErr','');
 $('noT').textContent=w.muestra?'Esta obra es de muestra':'Esta obra ya no está disponible';$('noX').textContent=w.muestra?'Está aquí mientras Alan sube sus pinturas. No se puede apartar.':'Mira las demás pinturas o vuelve pronto.'}
// Conteo de visitas: número al azar por navegador. No cuenta a quien administra ni a programas automáticos.
function visita(w){try{if(navigator.webdriver||localStorage.getItem('pa-admin')||w?.muestra)return;let v=localStorage.getItem('pa-v');if(!/^[a-f0-9]{32}$/.test(v||'')){v=[...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('');localStorage.setItem('pa-v',v)}api('rpc/pa_visita',{method:'POST',body:JSON.stringify({p_visitante:v,p_obra:w?.id||null})}).catch(()=>{})}catch{}}
async function comentarios(){const L=await api('pa_comentarios?select=nombre,texto,creado&estado=eq.publicado&order=creado.desc&limit=50');$('coms').innerHTML=L.map(c=>`<article class="com"><p>${esc(c.texto)}</p><p class="soft">${esc(c.nombre)}, ${new Date(c.creado).toLocaleDateString('es-MX',{dateStyle:'long'})}</p></article>`).join('')||'<p class="soft">Todavía no hay comentarios. El tuyo puede ser el primero.</p>'}
const menu=v=>{$('menu').hidden=!v;document.body.classList.toggle('open',v);$('mb').textContent=v?'Cerrar':'Menú';$('mb').setAttribute('aria-expanded',v)};
function route(){menu(false);const h=location.hash.slice(1),w=h.startsWith('obra-')&&find(h.slice(5));
 $('ficha').hidden=!w;$('tienda').hidden=!!w;document.title=w?w.titulo+' · Pinturas Alan':'Pinturas Alan';
 if(w){ficha(w);scrollTo(0,0);visita(w)}else{const t={obras:'secObras',pedir:'secPedir',preguntas:'secFaq',comentarios:'secCom'}[h];if(t)$(t).scrollIntoView();else{scrollTo(0,0);if(listo&&h.startsWith('obra-'))toast('Esa obra ya no está publicada')}}}

$('mb').onclick=()=>menu($('menu').hidden);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('menu').hidden){menu(false);$('mb').focus()}});
addEventListener('hashchange',route);
document.addEventListener('click',e=>{if(e.target.closest('[data-aviso]'))return $('aviso').showModal();const a=e.target.closest('a[href^="#"]');if(a&&a.getAttribute('href')===location.hash){e.preventDefault();route()}});
$('dF').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('dImg').src=foto(b.dataset.f);for(const x of $('dF').children)x.setAttribute('aria-pressed',x===b)};
for(const ev of['pointerover','focusin'])$('names').addEventListener(ev,e=>{if(e.target.dataset.n){auto=false;pick(e.target.dataset.n)}});
for(const i of['fq','ft','fs','fo','fd'])$(i).addEventListener('input',grid);

$('fP').onsubmit=async e=>{e.preventDefault();const v=i=>$(i).value.trim();if(v('pZ'))return;
 if(v('pN').length<2)return fail('pErr','Escribe tu nombre.','pN');const tel=v('pT').replace(/\D/g,'');if(tel.length<10||tel.length>13)return fail('pErr','El WhatsApp debe tener 10 dígitos.','pT');if(v('pC').length<2)return fail('pErr','Escribe tu ciudad.','pC');if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('pE')))return fail('pErr','Revisa el correo; debe verse como nombre@correo.com.','pE');if(!$('pA').checked)return fail('pErr','Para enviar, acepta el uso de tus datos.','pA');
 fail('pErr','');$('pB').disabled=true;$('pB').textContent='Enviando…';const w=cur,tipo=$('fP').elements.tipo.value;
 try{const f=await api('rpc/pa_solicitar',{method:'POST',body:JSON.stringify({p_obra:w.id,p_tipo:tipo,p_nombre:v('pN'),p_telefono:tel,p_correo:v('pE'),p_ciudad:v('pC'),p_mensaje:v('pM')})});
  $('fP').reset();$('fP').hidden=true;$('okT').textContent=`Tu folio es ${f}. ${tipo==='apartar'?`Alan te contactará para confirmar el apartado de “${w.titulo}”.`:`Alan te contactará con informes de “${w.titulo}”.`}`;$('ok').hidden=false;$('ok').focus();const r=$('ok').getBoundingClientRect();arte?.splash(r.left+r.width/2,r.top+30)
 }catch(x){fail('pErr',x.code==='P0001'?x.message+'.':'No se pudo enviar. Revisa tu internet e inténtalo de nuevo.')}
 $('pB').disabled=false;$('pB').textContent='Enviar a Alan'};

$('fC').onsubmit=async e=>{e.preventDefault();const n=$('cN').value.trim(),t=$('cT').value.trim();if($('cZ').value)return;
 if(n.length<2)return fail('cErr','Escribe tu nombre.','cN');if(t.length<3)return fail('cErr','Escribe tu comentario.','cT');fail('cErr','');$('cB').disabled=true;
 try{await api('rpc/pa_comentar',{method:'POST',body:JSON.stringify({p_nombre:n,p_texto:t})});$('fC').reset();$('fC').hidden=true;$('cOk').hidden=false;$('cOk').focus()}catch(x){fail('cErr',x.code==='P0001'?x.message+'.':'No se pudo enviar. Revisa tu internet e inténtalo de nuevo.')}
 $('cB').disabled=false};

if(arte){pinta=arte.cuadro($('puntos'),$('pImg'));let ve=false;new IntersectionObserver(e=>ve=e[0].isIntersecting,{threshold:.5}).observe($('stage'));
 setInterval(()=>{if(!auto||!ve||arte.quiet||document.hidden||$('stage').matches(':hover'))return;const a=[...$('names').children],i=a.findIndex(x=>x.dataset.n===sel);if(a.length>1)pick(a[(i+1)%a.length].dataset.n)},5000);
 const calma=v=>{arte.quiet=v;$('calma').textContent=v?'Activar animación':'Pausar animación';$('calma').setAttribute('aria-pressed',v);$('float').classList.toggle('still',v);if(!v)arte.wakeHero?.()};calma(arte.quiet);$('calma').onclick=()=>calma(!arte.quiet)}else $('calma').hidden=true;
// Con el enlace directo a comentarios, mantiene la sección en su lugar mientras cargan las fotos de arriba
if(location.hash==='#comentarios'){let fijo=true;for(const ev of['wheel','touchstart','pointerdown','keydown'])addEventListener(ev,()=>fijo=false,{once:true,passive:true});setTimeout(()=>fijo=false,8000);document.addEventListener('load',()=>{if(fijo&&listo&&location.hash==='#comentarios')$('secCom').scrollIntoView()},true)}
$('pImg').crossOrigin='anonymous';$('secPick').hidden=true;

comentarios().catch(()=>{$('coms').innerHTML='<p class="soft">No se pudieron cargar los comentarios.</p>'});visita();
(async()=>{try{
 const [o,a]=await Promise.all([api('pa_obras?select=*&publicada=eq.true&order=creado.desc'),api('pa_ajustes?select=*').catch(()=>[])]);
 const reales=o.filter(w=>!w.muestra);OBRAS=reales.length?reales:o;listo=true;
 if(!reales.length&&o.length){$('nota').textContent='Obras de muestra. Alan está por subir sus pinturas.';$('nota').hidden=false}
 const j=a[0]||{};if(/^\d{10,13}$/.test(j.whatsapp||'')){const n=j.whatsapp.length===10?'52'+j.whatsapp:j.whatsapp;$('wa').href='https://wa.me/'+n;$('wa').textContent='WhatsApp '+j.whatsapp;$('wa').hidden=false;$('avW').textContent=' o por WhatsApp al '+j.whatsapp}
 if(j.sobre){$('sobre').textContent=j.sobre;$('secSobre').hidden=false}
 portada();grid();route();arte?.hero($('lienzo'),OBRAS.slice(0,8).map(w=>foto(w.mini||w.foto))).catch(()=>{});
}catch(e){$('grid').innerHTML='<p class="vacio">No se pudieron cargar las obras. Revisa tu internet y recarga la página.</p>'}})();
}
