// Panel de Pinturas Alan. Los permisos reales están en la base de datos (RLS); aquí solo se muestra lo que la cuenta puede hacer.
{
const sb=supabase.createClient(PA_URL,PA_KEY,{auth:{storageKey:'pa-admin'}});
let yo,OBRAS=[],SOL=[],COM=[],RES=null,edit=null,principal=null,previa='',dets=[],tab='re',reloj,ocio=Date.now();
const malo=e=>{const m=e?.message||String(e);if(/Invalid login/i.test(m))return'Correo o contraseña incorrectos.';if(/rate limit/i.test(m))return'Demasiados intentos. Espera unos minutos.';if(/should be different/i.test(m))return'La nueva contraseña debe ser distinta a la anterior.';if(/weak|pwned|leaked|easy to guess/i.test(m))return'Esa contraseña es muy común. Elige otra.';if(/Password should/i.test(m))return'Usa mayúsculas, minúsculas, números y un símbolo.';if(/fetch|network/i.test(m))return'Sin conexión. Revisa tu internet.';return m};
const q=async p=>{const{data,error}=await p;if(error)throw error;return data};
const clave=(a,b)=>a.length<8||!/[A-Za-z]/.test(a)||!/\d/.test(a)?'Usa al menos 8 caracteres, con letras y números.':a!==b?'Las contraseñas no coinciden.':'';
const ver=x=>{for(const i of['login','nueva','panel'])$(i).hidden=i!==x;$('out').hidden=x==='login'};
const espera=async(b,f)=>{b.disabled=true;try{return await f()}finally{b.disabled=false}};

async function salir(m){clearInterval(reloj);yo=null;SOL=[];OBRAS=[];COM=[];RES=null;tab='re';$('s-sol').innerHTML='';$('lcom').innerHTML='';$('s-re').innerHTML='';$('list').innerHTML='';await sb.auth.signOut({scope:'local'});ver('login');fail('lErr',m||'')}
async function entrar(){const{data:{session}}=await sb.auth.getSession();if(!session)return ver('login');
 try{const f=await q(sb.from('pa_admins').select('*').eq('user_id',session.user.id));if(!f[0])return salir('Esta cuenta no tiene acceso al panel.');yo=f[0]}catch(e){ver('login');return fail('lErr',malo(e))}
 if(yo.debe_cambiar)return ver('nueva');
 ver('panel');document.querySelector('[data-t=cu]').hidden=yo.rol!=='super';form();ocio=Date.now();await todo();clearInterval(reloj);
 reloj=setInterval(()=>{if(Date.now()-ocio>30*6e4)return salir('Se cerró la sesión por inactividad.');if(!document.hidden)for(const f of[solicitudes,comentarios,resumen])f().catch(()=>{})},60000)}
async function todo(){try{await Promise.all([obras(),solicitudes(),ajustes(),comentarios(),resumen(),yo.rol==='super'?cuentas():0])}catch(e){toast(malo(e))}ir(tab)}
function ir(t){tab=t;for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.t===t);for(const s of['re','obras','sol','com','aj','cu'])$('s-'+s).hidden=s!==t}
for(const e of['pointerdown','keydown'])addEventListener(e,()=>ocio=Date.now());

// Obras
async function obras(){OBRAS=await q(sb.from('pa_obras').select('*').order('creado',{ascending:false}));pintaObras();pintaRes()}
const elige=(op,v,d)=>`<select ${d} aria-label="Estado">${Object.entries(op).map(([k,l])=>`<option value="${k}"${k===v?' selected':''}>${l}</option>`).join('')}</select>`;
function pintaObras(){const R=OBRAS.filter(o=>!o.muestra),b=$('oq').value.trim().toLowerCase(),L=R.filter(o=>!b||o.titulo.toLowerCase().includes(b));$('mu').hidden=R.length===OBRAS.length;
 document.querySelector('[data-t=obras]').textContent=`Obras (${R.length})`;
 $('list').innerHTML=L.map(w=>`<div class="row"><img src="${esc(foto(w.mini||w.foto))}" alt=""><div><h3>${esc(w.titulo)}</h3><p class="soft">${money(w.precio)}, ${esc(medidas(w)||'faltan medidas')}${w.publicada?'':', oculta'}</p></div><div class="acts">${elige(ESTADO,w.estado,`data-e="${esc(w.id)}"`)}<button class="ghost" data-ed="${esc(w.id)}">Editar</button><button class="ghost" data-del="${esc(w.id)}">Borrar</button></div></div>`).join('')||`<p class="vacio">${R.length?'Ninguna obra con ese título.':'Todavía no hay obras tuyas. Sube la primera con el formulario.'}</p>`}
const T={aT:'titulo',aX:'descripcion',aK:'tecnica',aS:'soporte',aE:'estilo',aM:'tema',aC:'serie'},N={aP:'precio',aY:'anio',aW:'ancho_cm',aA:'alto_cm',aG:'fondo_cm'},C={kF:'firmada',kC:'certificado',kM:'enmarcada',kL:'lista_colgar',kP:'publicada'};
function form(w){edit=w||null;principal=null;previa=w?foto(w.foto):'';dets=(w?.detalles||[]).map(p=>({p}));$('fA').reset();$('aH').textContent=w?'Editar obra':'Subir obra';$('aB').textContent=w?'Guardar cambios':'Publicar';$('aN').hidden=!w;$('aImg').hidden=!previa;if(previa)$('aImg').src=previa;
 if(w){for(const i in T)$(i).value=w[T[i]]||'';for(const i in N)$(i).value=w[N[i]]??'';for(const i in C)$(i).checked=w[C[i]];$('aZ').value=w.estado}pintaDets();fail('aErr','')}
function pintaDets(){$('aDs').innerHTML=dets.map((d,i)=>`<span><img src="${esc(d.u||foto(d.p))}" alt="Detalle ${i+1}"><button type="button" data-q="${i}" aria-label="Quitar detalle ${i+1}">×</button></span>`).join('')}
// Reescala y vuelve a codificar la foto: pesa menos y se borran los datos de ubicación
const reduce=(f,max,cal)=>new Promise((ok,no)=>{if(!/^image\/(jpeg|png|webp)$/.test(f.type))return no(new Error('Usa una foto JPG, PNG o WebP.'));if(f.size>25e6)return no(new Error('La foto pesa más de 25 MB.'));const u=URL.createObjectURL(f),i=new Image;i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(new Error('No se pudo procesar la foto.')),'image/jpeg',cal)};i.onerror=()=>{URL.revokeObjectURL(u);no(new Error('No se pudo leer esa foto.'))};i.src=u});
async function toma(f){if(!f)return;try{const[g,m]=await Promise.all([reduce(f,1800,.86),reduce(f,720,.8)]);principal={g,m};$('aImg').src=URL.createObjectURL(m);$('aImg').hidden=false;fail('aErr','')}catch(e){$('aF').value='';fail('aErr',malo(e))}}
$('aF').onchange=e=>toma(e.target.files[0]);
const dr=$('drop');dr.ondragover=e=>{e.preventDefault();dr.classList.add('on')};dr.ondragleave=()=>dr.classList.remove('on');dr.ondrop=e=>{e.preventDefault();dr.classList.remove('on');toma(e.dataTransfer.files[0])};
$('aD').onchange=async e=>{const F=[...e.target.files];e.target.value='';for(const f of F){if(dets.length>=4){fail('aErr','Puedes poner hasta 4 fotos de detalle.');break}try{const b=await reduce(f,1400,.84);dets.push({b,u:URL.createObjectURL(b)})}catch(x){fail('aErr',malo(x))}}pintaDets()};
$('aDs').onclick=e=>{if(e.target.dataset.q){dets.splice(+e.target.dataset.q,1);pintaDets()}};
$('aN').onclick=()=>form();$('oq').oninput=pintaObras;
$('fA').onsubmit=e=>{e.preventDefault();const v=i=>$(i).value.trim();
 if(!principal&&!edit)return fail('aErr','Agrega la foto de la obra.','aF');if(!v('aT'))return fail('aErr','Escribe el título.','aT');
 for(const[i,m]of[['aP','Revisa el precio.'],['aW','Revisa el ancho.'],['aA','Revisa el alto.']])if($(i).validity.badInput||v(i)&&!(+v(i)>0))return fail('aErr',m,i);
 if(!v('aW')!==!v('aA'))return fail('aErr','Escribe las dos medidas, ancho y alto.',v('aW')?'aA':'aW');
 if(v('aY')&&!(+v('aY')>=1900&&+v('aY')<=2100))return fail('aErr','Revisa el año.','aY');if(v('aG')&&!(+v('aG')>0))return fail('aErr','Revisa el grosor.','aG');
 fail('aErr','');const ant=edit,nuevas=[];
 espera($('aB'),async()=>{$('aB').textContent='Guardando…';try{
  const sube=async b=>{const p=`obras/${crypto.randomUUID()}.jpg`;await q(sb.storage.from('pa-fotos').upload(p,b,{contentType:'image/jpeg',cacheControl:'31536000'}));nuevas.push(p);return p};
  const w={estado:$('aZ').value,actualizado:new Date().toISOString()};for(const i in T)w[T[i]]=v(i);for(const i in N)w[N[i]]=v(i)?+v(i):null;for(const i in C)w[C[i]]=$(i).checked;
  if(principal){w.foto=await sube(principal.g);w.mini=await sube(principal.m)}
  w.detalles=[];for(const d of dets)w.detalles.push(d.p||await sube(d.b));
  const r=await q(ant?sb.from('pa_obras').update(w).eq('id',ant.id).select():sb.from('pa_obras').insert(w).select());if(!r.length)throw new Error('No se pudo guardar.');
  if(ant){const n=r[0],viejas=[ant.foto,ant.mini,...ant.detalles].filter(p=>p&&![n.foto,n.mini,...n.detalles].includes(p));if(viejas.length)sb.storage.from('pa-fotos').remove(viejas)}
  form();toast(ant?'Cambios guardados':w.publicada?'Obra publicada':'Obra guardada, oculta');await obras()
 }catch(x){if(nuevas.length)sb.storage.from('pa-fotos').remove(nuevas);fail('aErr',malo(x));$('aB').textContent=ant?'Guardar cambios':'Publicar'}})};
$('list').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ed){form(OBRAS.find(o=>o.id===b.dataset.ed));$('aH').scrollIntoView({block:'center'});$('aT').focus({preventScroll:true})}
 if(b.dataset.del){const w=OBRAS.find(o=>o.id===b.dataset.del);toast(`¿Borrar “${w.titulo}” para siempre?`,'Sí, borrar',async()=>{try{const r=await q(sb.from('pa_obras').delete().eq('id',w.id).select('id'));if(!r.length)throw new Error('No se pudo borrar.');sb.storage.from('pa-fotos').remove([w.foto,w.mini,...w.detalles].filter(Boolean));if(edit?.id===w.id)form();await obras();toast('Obra borrada')}catch(x){toast(malo(x))}})}};
$('list').onchange=async e=>{const id=e.target.dataset.e;if(!id)return;try{await q(sb.from('pa_obras').update({estado:e.target.value}).eq('id',id).select());toast('Estado actualizado')}catch(x){toast(malo(x))}await obras().catch(()=>{})};
$('muB').onclick=()=>toast('¿Borrar las obras de muestra?','Sí, borrar',async()=>{try{await q(sb.from('pa_obras').delete().eq('muestra',true).select('id'));await obras();toast('Muestras borradas')}catch(x){toast(malo(x))}});

// Resumen
async function resumen(){RES=await q(sb.rpc('pa_resumen'));pintaRes()}
function pintaRes(){if(!RES)return;const R=OBRAS.filter(o=>!o.muestra),c=e=>R.filter(o=>o.estado===e).length,oc=R.filter(o=>!o.publicada).length,f=(t,L)=>`<div class="box"><h2 style="font-size:28px">${t}</h2><dl class="cifras">${L.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>`;
 const V=[...R].sort((a,b)=>(RES.obras[b.id]||0)-(RES.obras[a.id]||0));
 $('s-re').innerHTML=`<div class="cols">${f('Visitas',[['Hoy',RES.hoy],['Últimos 7 días',RES.semana],['En total',RES.visitas],['Personas distintas',RES.personas]])}${f('Pinturas',[['En total',R.length],['Disponibles',c('disponible')],['Apartadas',c('apartada')],['Vendidas',c('vendida')],...(oc?[['Ocultas',oc]]:[])])}</div><p class="soft" style="margin:16px 0 34px">${RES.desde?`Se cuenta desde el ${new Date(RES.desde).toLocaleDateString('es-MX',{dateStyle:'long'})}.`:'Todavía no hay visitas contadas.'} Si alguien vuelve antes de 30 minutos, es la misma visita. Las tuyas no cuentan en el navegador donde tienes abierta tu sesión.</p>${V.length?`<h2 style="font-size:28px;margin-bottom:14px">Veces que abrieron cada pintura</h2>${V.map(w=>`<div class="row"><img src="${esc(foto(w.mini||w.foto))}" alt=""><h3>${esc(w.titulo)}</h3><span class="num">${RES.obras[w.id]||0}</span></div>`).join('')}`:''}`}

// Comentarios
const LINK='https://www.appsromero.com/pinturasalan/#comentarios';$('cL').value=LINK;$('cW').href='https://wa.me/?text='+encodeURIComponent('Hola, soy Alan. Me ayudaría mucho que me dejaras un comentario sobre mis pinturas: '+LINK);
$('cL').onfocus=()=>$('cL').select();
$('cC').onclick=async()=>{try{await navigator.clipboard.writeText(LINK);toast('Enlace copiado')}catch{$('cL').focus();toast('Mantén presionado el enlace para copiarlo')}};
async function comentarios(){const antes=COM[0]?.id,D=await q(sb.from('pa_comentarios').select('*').order('creado',{ascending:false}).limit(300));if(antes&&D[0]?.id!==antes&&D.some(d=>d.id===antes))toast('Llegó un comentario nuevo');COM=D;pintaCom()}
function pintaCom(){const n=COM.filter(c=>c.estado==='nuevo').length,E={nuevo:'Por aprobar',publicado:'Publicado',oculto:'Oculto'};document.querySelector('[data-t=com]').textContent=`Comentarios (${COM.length}${n?`, ${n} por aprobar`:''})`;
 $('lcom').innerHTML=COM.map(c=>`<div class="order"><div><h3>${esc(c.nombre)}</h3><p class="soft">${new Date(c.creado).toLocaleString('es-MX',{dateStyle:'medium',timeStyle:'short'})}, ${E[c.estado].toLowerCase()}</p><p style="white-space:pre-line;overflow-wrap:anywhere;margin-top:8px">${esc(c.texto)}</p></div><div class="acts" style="align-content:start">${c.estado==='publicado'?'':`<button data-p="${esc(c.id)}">Publicar</button>`}${c.estado==='oculto'?'':`<button class="ghost" data-o="${esc(c.id)}">Ocultar</button>`}<button class="ghost" data-x="${esc(c.id)}">Borrar</button></div></div>`).join('')||'<p class="vacio">Aún no hay comentarios. Manda el enlace para recibir los primeros.</p>'}
$('lcom').onclick=async e=>{const d=e.target.dataset,id=d.p||d.o;if(id)try{const r=await q(sb.from('pa_comentarios').update({estado:d.p?'publicado':'oculto'}).eq('id',id).select('id'));if(!r.length)throw new Error('No se pudo guardar.');await comentarios();toast(d.p?'Comentario publicado':'Comentario oculto')}catch(x){toast(malo(x))}
 if(d.x)toast('¿Borrar este comentario para siempre?','Sí, borrar',async()=>{try{const r=await q(sb.from('pa_comentarios').delete().eq('id',d.x).select('id'));if(!r.length)throw new Error('No se pudo borrar.');await comentarios();toast('Comentario borrado')}catch(x){toast(malo(x))}})};

// Solicitudes
const ES={nueva:'Nueva',contactada:'Contactada',apartada:'Apartada',vendida:'Vendida',cancelada:'Cancelada'};
async function solicitudes(){const antes=SOL.length?SOL[0].id:null,D=await q(sb.from('pa_solicitudes').select('*').order('creado',{ascending:false}).limit(300));if(antes&&D[0]?.id!==antes&&D.some(d=>d.id===antes))toast('Llegó una solicitud nueva');if(!$('s-sol').contains(document.activeElement)||document.activeElement.tagName==='BUTTON'){SOL=D;pintaSol()}}
function pintaSol(){const n=SOL.filter(s=>s.estado==='nueva').length;document.querySelector('[data-t=sol]').textContent=`Solicitudes (${SOL.length}${n?`, ${n} nueva${n>1?'s':''}`:''})`;document.title=(n?`(${n}) `:'')+'Panel · Pinturas Alan';
 $('s-sol').innerHTML=SOL.map(s=>{const t=s.telefono.length===10?'52'+s.telefono:s.telefono,m=encodeURIComponent(`Hola ${s.nombre}, soy Alan. Recibí tu solicitud ${s.folio} sobre la pintura "${s.obra_titulo}".`);return`<div class="order"><div><h3>${esc(s.nombre)} ${s.tipo==='apartar'?'quiere apartar':'pide informes de'} “${esc(s.obra_titulo)}”</h3><p class="soft">${esc(s.folio)}, ${new Date(s.creado).toLocaleString('es-MX',{dateStyle:'medium',timeStyle:'short'})}, ${esc(s.ciudad)}${s.precio?', '+money(s.precio):''}</p><p class="soft"><a href="https://wa.me/${esc(t)}?text=${m}" target="_blank" rel="noopener">WhatsApp ${esc(s.telefono)}</a> &nbsp; <a href="mailto:${esc(s.correo)}">${esc(s.correo)}</a></p>${s.mensaje?`<p style="white-space:pre-line">${esc(s.mensaje)}</p>`:''}<label style="margin-top:10px">Nota privada<input data-n="${esc(s.id)}" maxlength="1000" value="${esc(s.nota)}"></label></div><div class="acts" style="align-content:start">${elige(ES,s.estado,`data-s="${esc(s.id)}"`)}<button class="ghost" data-x="${esc(s.id)}">Borrar</button></div></div>`}).join('')||'<p class="vacio">Aún no hay solicitudes. Cuando alguien quiera una obra, aparecerá aquí.</p>'}
$('s-sol').onchange=async e=>{const d=e.target.dataset;try{if(d.n){await q(sb.from('pa_solicitudes').update({nota:e.target.value}).eq('id',d.n).select('id'));SOL.find(s=>s.id===d.n).nota=e.target.value;toast('Nota guardada')}
 if(d.s){const s=SOL.find(x=>x.id===d.s),v=e.target.value;await q(sb.from('pa_solicitudes').update({estado:v}).eq('id',s.id).select('id'));let m='Solicitud actualizada';if((v==='apartada'||v==='vendida')&&s.obra_id){await q(sb.from('pa_obras').update({estado:v}).eq('id',s.obra_id).select('id'));await obras();m=`“${s.obra_titulo}” quedó como ${v}`}e.target.blur();await solicitudes();toast(m)}}catch(x){toast(malo(x))}};
$('s-sol').onclick=e=>{const id=e.target.dataset.x;if(id)toast('¿Borrar esta solicitud y los datos del comprador?','Sí, borrar',async()=>{try{await q(sb.from('pa_solicitudes').delete().eq('id',id).select('id'));await solicitudes();toast('Solicitud borrada')}catch(x){toast(malo(x))}})};

// Ajustes y avisos
async function ajustes(){const[a,p]=await Promise.all([q(sb.from('pa_ajustes').select('*').single()),q(sb.from('pa_privado').select('*').single())]);$('jC').value=p.correo_avisos;$('jW').value=a.whatsapp;$('jS').value=a.sobre;if(!p.correo_avisos)$('jR').textContent='Aún no hay correo: las solicitudes solo se ven en este panel.'}
const guarda=async()=>{const c=$('jC').value.trim().toLowerCase(),w=$('jW').value.replace(/\D/g,'');if(c&&!/^[^\s@\/?#]+@[^\s@\/?#]+\.[^\s@\/?#]{2,}$/.test(c))return fail('jErr','Revisa el correo.','jC');if(w&&(w.length<10||w.length>13))return fail('jErr','El WhatsApp debe tener 10 dígitos.','jW');fail('jErr','');
 await q(sb.from('pa_privado').update({correo_avisos:c}).eq('id',1).select());await q(sb.from('pa_ajustes').update({whatsapp:w,sobre:$('jS').value.trim()}).eq('id',1).select());$('jR').textContent='';return true};
$('fJ').onsubmit=e=>{e.preventDefault();espera(e.submitter,async()=>{try{if(await guarda())toast('Ajustes guardados')}catch(x){fail('jErr',malo(x))}})};
$('jT').onclick=()=>espera($('jT'),async()=>{try{if(!await guarda())return;if(!$('jC').value.trim())return fail('jErr','Escribe primero el correo.','jC');$('jR').textContent='Enviando…';const id=await q(sb.rpc('pa_aviso_prueba'));let r=null;for(let k=0;k<8&&!r;k++){await new Promise(s=>setTimeout(s,1500));r=await q(sb.rpc('pa_aviso_estado',{p_id:id}))}
 let j={};try{j=JSON.parse(r?.respuesta||'{}')}catch{}
 $('jR').textContent=!r?'El servicio de correo tardó en responder. Revisa la bandeja en unos minutos.':/activ/i.test(j.message||'')?'Falta un paso: llegó un correo de FormSubmit. Ábrelo, presiona “Activate Form” y vuelve a probar.':String(j.success)==='true'?'Aviso enviado. Revisa la bandeja y el correo no deseado.':'El servicio de correo no aceptó el aviso: '+(j.message||r.error||'código '+r.estado)}catch(x){$('jR').textContent='';fail('jErr',malo(x))}});
const cambia=async(a,b,err)=>{const m=clave($(a).value,$(b).value);if(m)return fail(err,m,a);try{const{error}=await sb.auth.updateUser({password:$(a).value});if(error)throw error;await q(sb.rpc('pa_clave_cambiada'));$(a).value=$(b).value='';fail(err,'');toast('Contraseña cambiada');return true}catch(x){return fail(err,malo(x))}};
$('fK').onsubmit=e=>{e.preventDefault();espera(e.submitter,()=>cambia('kA','kB','kErr'))};
$('fN').onsubmit=e=>{e.preventDefault();espera(e.submitter,async()=>{if(await cambia('nP','nQ','nErr'))await entrar()})};

// Cuentas (solo administrador principal)
const fn=async b=>{const{data,error}=await sb.functions.invoke('pa-usuarios',{body:b});if(error){let m='';try{m=(await error.context.json()).error}catch{}throw new Error(m||error.message)}return data};
async function cuentas(){try{const{admins}=await fn({accion:'listar'});$('cuentas').innerHTML=admins.map(a=>`<div class="order"><div><h3>${esc(a.nombre||a.email)}</h3><p class="soft">${esc(a.email)}, ${a.rol==='super'?'administrador principal':'administra obras y solicitudes'}</p></div>${a.creada_aqui?`<div class="acts"><button class="ghost" data-r="${esc(a.user_id)}">Restablecer contraseña</button><button class="ghost" data-b="${esc(a.user_id)}">Quitar acceso</button></div>`:''}</div>`).join('')}catch(x){$('cuentas').innerHTML=`<p class="err">${esc(malo(x))}</p>`}}
$('cuentas').onclick=e=>{const d=e.target.dataset;if(d.r){const p=[...crypto.getRandomValues(new Uint8Array(10))].map(n=>'abcdefghjkmnpqrstuvwxyz'[n%23]).join('')+'-'+(crypto.getRandomValues(new Uint16Array(1))[0]%9000+1000)+'A';toast('¿Crear una contraseña temporal nueva?','Sí, crear',async()=>{try{await fn({accion:'restablecer',user_id:d.r,password:p});const m=document.createElement('p');m.className='box';m.textContent='Contraseña temporal: '+p+' (cópiala ahora, no se vuelve a mostrar)';$('cuentas').prepend(m)}catch(x){toast(malo(x))}})}
 if(d.b)toast('¿Quitar el acceso y borrar esta cuenta?','Sí, quitar',async()=>{try{await fn({accion:'eliminar',user_id:d.b});await cuentas();toast('Acceso eliminado')}catch(x){toast(malo(x))}})};
$('fU').onsubmit=e=>{e.preventDefault();const p=$('uP').value,m=clave(p,p);if(m)return fail('uErr',m,'uP');espera(e.submitter,async()=>{try{await fn({accion:'crear',nombre:$('uN').value.trim(),email:$('uE').value.trim(),password:p});fail('uErr','');$('fU').reset();await cuentas();toast('Cuenta creada. Pásale a Alan su correo y contraseña temporal.')}catch(x){fail('uErr',malo(x))}})};

$('tabs').onclick=e=>e.target.dataset.t&&ir(e.target.dataset.t);
$('out').onclick=()=>salir();
$('fL').onsubmit=e=>{e.preventDefault();espera($('lB'),async()=>{const{error}=await sb.auth.signInWithPassword({email:$('lE').value.trim().toLowerCase(),password:$('lP').value});$('lP').value='';if(error)return fail('lErr',malo(error),'lP');fail('lErr','');await entrar()})};
entrar();
}
