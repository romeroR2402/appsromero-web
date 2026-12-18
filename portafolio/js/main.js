/* =========================================================
   Lógica del portafolio: renderiza el contenido de data.js
   y agrega interacciones.
   ========================================================= */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const waLink = (txt) => `https://wa.me/${PERFIL.whatsapp}?text=${encodeURIComponent(txt)}`;
const mailLink = (asunto, txt) => `mailto:${PERFIL.correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(txt)}`;

/* ---------- Marca generada (cuando no hay logotipo) ----------
   Insignia vectorial con la sigla y los colores: nítida a cualquier tamaño. */
let marcaId = 0;
function marca(sigla, [c1, c2], size = 56) {
  const id = `mg${++marcaId}`;
  const fs = sigla.length <= 2 ? 42 : 30;
  return `
    <svg class="marca" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${esc(c1)}"/><stop offset="1" stop-color="${esc(c2)}"/>
      </linearGradient></defs>
      <rect x="2" y="2" width="96" height="96" rx="26" fill="url(#${id})"/>
      <rect x="2" y="2" width="96" height="96" rx="26" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2"/>
      <ellipse cx="50" cy="50" rx="40" ry="15" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2" transform="rotate(-28 50 50)"/>
      <circle cx="82" cy="30" r="4" fill="#fff" fill-opacity=".85"/>
      <text x="50" y="50" dy=".35em" text-anchor="middle" font-family="Space Grotesk, Inter, sans-serif" font-weight="700" font-size="${fs}" letter-spacing="-1" fill="#fff">${esc(sigla)}</text>
    </svg>`;
}

/* ---------- Perfil y contacto ---------- */
function renderPerfil() {
  const P = PERFIL;
  const full = `${P.nombre} ${P.apellido}`.trim();
  const set = (sel, val) => $$(sel).forEach((e) => (e.textContent = val));
  set("[data-nombre-completo]", full);
  set("[data-iniciales]", P.iniciales);
  set("[data-ubicacion]", P.ubicacion);
  set("[data-formacion]", P.formacion);
  set("[data-correo]", P.correo);
  set("[data-whatsapp]", P.whatsappTexto);
  $("#puesto").textContent = P.puesto;
  $("#titulo").textContent = P.titulo;
  $("#valor").textContent = P.valor;
  $("#foto").src = P.foto;
  $("#foto").alt = `Foto de ${full}`;

  $$("[data-linkedin]").forEach((a) => (a.href = P.linkedin));
  $("#cWa").href = waLink(`Hola ${P.apodo || P.nombre}, vi tu portafolio y me gustaría platicar contigo.`);
  $("#cMail").href = `mailto:${P.correo}`;
  if (!P.whatsapp) $("#cWa").hidden = true;
  if (!P.correo) $("#cMail").hidden = true;

  $("#sobreMi").innerHTML = P.sobreMi.map((p) => `<p>${esc(p)}</p>`).join("");
  $("#stats").innerHTML = P.stats
    .map(
      (s, i) => `
      <div class="stat glass reveal" style="--d:${i * 90}ms">
        <strong><span data-count="${s.valor === "auto" ? PROYECTOS.length : s.valor}">${s.valor === "auto" ? PROYECTOS.length : s.valor}</span>${esc(s.sufijo)}</strong>
        <span>${esc(s.etiqueta)}</span>
      </div>`
    )
    .join("");
  $("#year").textContent = new Date().getFullYear();

  // Formación, cursos, certificaciones e idiomas
  $("#escuela").textContent = P.escuela || "";
  const lista = (titulo, items) => items && items.length
    ? `<div class="edu__group"><h4>${esc(titulo)}</h4><ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";
  $("#eduExtra").innerHTML = lista("Cursos", P.cursos) + lista("Certificaciones", P.certificaciones) + lista("Idiomas", P.idiomas);
}

/* ---------- Qué hago ---------- */
function renderServicios() {
  $("#services").innerHTML = SERVICIOS.map(
    (s, i) => `
    <div class="service glass glow-border reveal" style="--d:${i * 70}ms">
      <span class="service__icon" aria-hidden="true">${esc(s.icono)}</span>
      <h4>${esc(s.titulo)}</h4>
      <p>${esc(s.texto)}</p>
    </div>`
  ).join("");
}

/* ---------- Experiencia ---------- */
function renderExperiencia() {
  $("#timeline").innerHTML = EXPERIENCIA.map(
    (e, i) => `
    <li class="tl-item reveal" style="--d:${i * 80}ms">
      <div class="tl-dot" aria-hidden="true"></div>
      <article class="tl-card glass glow-border">
        <div class="tl-top">
          <div class="tl-logo" aria-hidden="true">${e.logo ? `<img src="${esc(e.logo)}" alt="" />` : marca(e.sigla || e.empresa.charAt(0), e.colores || ["#7c3aed", "#2563eb"], 56)}</div>
          <div>
            <h3>${esc(e.cargo)}</h3>
            <p class="tl-company">${esc(e.empresa)}${e.detalle ? ` <span>· ${esc(e.detalle)}</span>` : ""}</p>
          </div>
          <span class="tl-period">${esc(e.periodo)}</span>
        </div>
        <p class="tl-mod">${esc(e.modalidad)}</p>
        <p>${esc(e.descripcion)}</p>
        <div class="tags" aria-label="Herramientas">${e.herramientas.map((h) => `<span>${esc(h)}</span>`).join("")}</div>
      </article>
    </li>`
  ).join("");
}

/* ---------- Proyectos ---------- */
function media(p) {
  if (p.imagen) return `<img src="${esc(p.imagen)}" alt="${esc(p.alt || `Proyecto ${p.titulo}`)}" loading="lazy" />`;
  const fondo = `--c1:${esc(p.colores[0])};--c2:${esc(p.colores[1])}`;
  if (p.logo) {
    return `
    <div class="ph ph--logo" style="${fondo}">
      <div class="logo-plate logo-plate--${p.logoFondo === "oscuro" ? "dark" : "light"}">
        <img src="${esc(p.logo)}" alt="Logotipo de ${esc(p.titulo)}" loading="lazy" />
      </div>
    </div>`;
  }
  return `
    <div class="ph ph--marca" style="${fondo}" role="img" aria-label="Marca de ${esc(p.titulo)}">
      ${marca(p.sigla || p.titulo.slice(0, 2), p.colores, 92)}
      <span class="ph__name" aria-hidden="true">${esc(p.titulo)}</span>
    </div>`;
}

let filtro = "Todos";
function renderFiltros() {
  const orden = ["Salud", "Fintech", "Fitness", "Educación", "Hotelería", "E-commerce", "Inteligencia artificial", "Herramientas internas", "Gobierno", "Privado"];
  const cats = ["Todos", ...[...new Set(PROYECTOS.map((p) => p.categoria))].sort((a, b) => (orden.indexOf(a) + 1 || 99) - (orden.indexOf(b) + 1 || 99))];
  $("#filters").innerHTML = cats
    .map((c) => `<button type="button" class="filter ${c === filtro ? "is-active" : ""}" aria-pressed="${c === filtro}" data-f="${esc(c)}">${esc(c)}</button>`)
    .join("");
  $$(".filter").forEach((b) =>
    b.addEventListener("click", () => {
      filtro = b.dataset.f;
      $$(".filter").forEach((x) => {
        x.classList.toggle("is-active", x === b);
        x.setAttribute("aria-pressed", x === b);
      });
      renderProyectos();
    })
  );
}

function renderProyectos() {
  const lista = PROYECTOS.filter((p) => filtro === "Todos" || p.categoria === filtro);
  const grid = $("#projects");
  grid.innerHTML = lista
    .map(
      (p, k) => `
    <article class="project glass glow-border" style="--d:${k * 70}ms">
      <div class="project__media">${media(p)}<span class="project__cat">${esc(p.categoria)}</span></div>
      <div class="project__info">
        ${p.via || p.anio ? `<div class="project__meta"><span>${esc(p.via)}</span><span>${esc(p.anio || "")}</span></div>` : ""}
        <h3>${esc(p.titulo)}</h3>
        <p>${esc(p.descripcion)}</p>
        <div class="tags">${p.etiquetas.map((h) => `<span>${esc(h)}</span>`).join("")}</div>
        ${p.enlace ? `<a class="project__more" href="${esc(p.enlace)}" target="_blank" rel="noopener">Ver proyecto <span aria-hidden="true">↗</span></a>` : ""}
      </div>
    </article>`
    )
    .join("");
  $$(".project", grid).forEach((card) => {
    requestAnimationFrame(() => card.classList.add("in"));
    tilt(card);
  });
}

/* ---------- Habilidades ---------- */
function renderHabilidades() {
  $("#skills").innerHTML = HABILIDADES.map(
    (g, i) => `
    <div class="skill glass glow-border reveal" style="--d:${i * 90}ms">
      <div class="skill__icon" aria-hidden="true">${esc(g.icono)}</div>
      <h3>${esc(g.grupo)}</h3>
      <ul class="tags">${g.items.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
    </div>`
  ).join("");
}

/* ---------- Formulario de contacto ---------- */
function formulario() {
  const form = $("#form"), btn = $("#f-send"), status = $("#f-status");
  let enviando = false;
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (enviando) return;
    status.className = "form__status";
    const v = (n) => form.elements[n].value.trim();
    if (form.elements._honey.value) return; // bot
    // Validación accesible
    const campos = ["nombre", "correo", "mensaje"];
    let primero = null;
    campos.forEach((n) => {
      const el = form.elements[n];
      const ok = el.value.trim() && el.checkValidity();
      el.setAttribute("aria-invalid", ok ? "false" : "true");
      if (!ok && !primero) primero = el;
    });
    if (primero) {
      status.textContent = "Revisa los campos marcados: nombre, un correo válido y tu mensaje.";
      status.classList.add("is-error");
      primero.focus();
      return;
    }

    const datos = { Nombre: v("nombre"), Correo: v("correo"), Mensaje: v("mensaje") };
    const texto = Object.entries(datos).map(([k, x]) => `${k}: ${x}`).join("\n");
    enviando = true; btn.disabled = true; btn.textContent = "Enviando…";
    let ok = false;
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 15000);
      const r = await fetch(`https://formsubmit.co/ajax/${PERFIL.correo}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ _subject: `Portafolio: mensaje de ${datos.Nombre}`, _template: "table", _captcha: "false", _replyto: datos.Correo, ...datos }),
        signal: ctrl.signal,
      });
      clearTimeout(t);
      const j = await r.json().catch(() => ({}));
      ok = r.ok && String(j.success) === "true";
    } catch (_) {}
    enviando = false; btn.disabled = false; btn.textContent = "Enviar mensaje";

    if (ok) {
      status.textContent = "¡Gracias! Recibí tu mensaje y te responderé pronto.";
      status.classList.add("is-ok");
      form.reset();
    } else {
      status.innerHTML = `No se pudo enviar el mensaje. Puedes mandarlo por
        <a href="${esc(waLink(`Hola ${PERFIL.apodo}, vi tu portafolio.\n${texto}`))}" target="_blank" rel="noopener">WhatsApp</a> o por
        <a href="${esc(mailLink(`Portafolio: mensaje de ${datos.Nombre}`, texto))}">correo</a>.`;
      status.classList.add("is-error");
    }
  });
}

/* ---------- Efectos ---------- */
function typing() {
  const el = $("#typing");
  const roles = PERFIL.roles;
  if (reduce) { el.textContent = roles[0]; return; }
  let r = 0, c = 0, borrando = false;
  (function tick() {
    const palabra = roles[r];
    el.textContent = palabra.slice(0, c);
    if (!borrando && c < palabra.length) c++;
    else if (!borrando) { borrando = true; return setTimeout(tick, 1600); }
    else if (c > 0) c--;
    else { borrando = false; r = (r + 1) % roles.length; }
    setTimeout(tick, borrando ? 40 : 85);
  })();
}

function reveals() {
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        if (!reduce) $$("[data-count]", e.target).forEach(contar);
        io.unobserve(e.target);
      }),
    { threshold: 0.15 }
  );
  $$(".reveal").forEach((el) => io.observe(el));
}

function contar(el) {
  const fin = +el.dataset.count, t0 = performance.now(), dur = 1600;
  (function step(t) {
    const k = Math.min(1, Math.max(0, (t - t0) / dur));
    el.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  })(t0);
}

function tilt(card) {
  if (reduce || matchMedia("(hover: none)").matches) return;
  card.addEventListener("mousemove", (e) => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `perspective(900px) rotateX(${-y * 6}deg) rotateY(${x * 6}deg) translateY(-6px)`;
    card.style.setProperty("--mx", `${(x + 0.5) * 100}%`);
    card.style.setProperty("--my", `${(y + 0.5) * 100}%`);
  });
  card.addEventListener("mouseleave", () => (card.style.transform = ""));
}

function magnetic() {
  if (reduce || matchMedia("(hover: none)").matches) return;
  $$(".magnetic").forEach((b) => {
    b.addEventListener("mousemove", (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    b.addEventListener("mouseleave", () => (b.style.transform = ""));
  });
}

function sentinelParallax() {
  const el = $("#sentinel");
  if (!el || reduce || matchMedia("(hover: none)").matches) return;
  window.addEventListener("mousemove", (e) => {
    const x = (e.clientX / innerWidth - 0.5) * -22, y = (e.clientY / innerHeight - 0.5) * -12;
    el.style.setProperty("--px", `${x.toFixed(1)}px`);
    el.style.setProperty("--py", `${y.toFixed(1)}px`);
  });
}

function cursorGlow() {
  const g = $(".cursor-glow");
  window.addEventListener("mousemove", (e) => {
    g.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    g.style.opacity = 1;
  });
}

function nav() {
  const navEl = $("#nav"), toggle = $("#navToggle");
  const links = $$("#navLinks a[href^='#']");
  const setOpen = (open) => {
    navEl.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open);
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  };
  window.addEventListener("scroll", () => {
    navEl.classList.toggle("is-scrolled", scrollY > 30);
    let actual = "";
    $$("main section").forEach((s) => { if (scrollY >= s.offsetTop - 200) actual = s.id; });
    links.forEach((a) => {
      const on = a.getAttribute("href") === `#${actual}`;
      a.classList.toggle("is-active", on);
      on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
    });
  });
  toggle.addEventListener("click", () => setOpen(!navEl.classList.contains("is-open")));
  links.forEach((a) => a.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", (e) => e.key === "Escape" && setOpen(false));
}

/* ---------- Init ---------- */
renderPerfil();
renderServicios();
renderExperiencia();
renderFiltros();
renderProyectos();
renderHabilidades();
formulario();
reveals();
typing();
magnetic();
cursorGlow();
sentinelParallax();
nav();
