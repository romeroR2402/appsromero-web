// Conexión pública a Supabase. La clave es PUBLISHABLE (pública por diseño): la seguridad está en las reglas RLS de las tablas pa_*.
// NUNCA pegues aquí la clave secreta / service_role.
const PA_URL='https://vsmseukmtshfkswlhdmq.supabase.co',PA_KEY='sb_publishable_J6IcD8ARpQ6oxaNwzfUnzw_0nR8rW6_';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),money=n=>n==null?'Precio a consultar':'$'+Number(n).toLocaleString('es-MX',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})+' MXN';
const foto=p=>!p?'':/^(muestra|alan)\//.test(p)?p:PA_URL+'/storage/v1/object/public/pa-fotos/'+p.split('/').map(encodeURIComponent).join('/');
const ESTADO={disponible:'Disponible',apartada:'Apartada',vendida:'Vendida'},medidas=w=>!w.ancho_cm||!w.alto_cm?'':`${+w.ancho_cm} × ${+w.alto_cm}${w.fondo_cm?' × '+ +w.fondo_cm:''} cm`,tec=w=>[w.tecnica,w.soporte].filter(Boolean).join(' sobre ').replace(/ sobre (.)/,(_,c)=>' sobre '+c.toLowerCase());
const fail=(e,m,f)=>{$(e).textContent=m;$(e).hidden=!m;if(m&&f)$(f).focus();return !m};
let tmToast;const toast=(m,boton,accion)=>{const t=$('toast');t.textContent=m;if(boton){const b=document.createElement('button');b.textContent=boton;b.onclick=()=>{accion();t.hidden=true};t.append(b)}t.hidden=false;clearTimeout(tmToast);tmToast=setTimeout(()=>t.hidden=true,7000)};
