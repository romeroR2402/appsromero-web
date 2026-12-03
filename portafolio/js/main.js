/* =========================================================
   Lógica del portafolio: renderiza el contenido de data.js
   y agrega interacciones.
   ========================================================= */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

/* ---------- Perfil y contacto ---------- */
function renderPerfil() {
  const P = PERFIL;
  const full = `${P.nombre} ${P.apellido}`.trim();
  document.title = `${full} · ${P.rol}`;
  $$("[data-nombre]").forEach((e) => (e.textContent = P.nombre));
  $$("[data-nombre-completo]").forEach((e) => (e.textContent = full));
  $$("[data-iniciales]").forEach((e) => (e.textContent = P.iniciales));
  $$("[data-correo]").forEach((e) => (e.textContent = P.correo));
  $$("[data-telefono]").forEach((e) => (e.textContent = P.telefono));
  $$("[data-ubicacion]").forEach((e) => (e.textContent = P.ubicacion));
  $("#bio").textContent = P.bio;
  $("#foto").src = P.foto;
  $("#foto").alt = `Foto de ${full}`;
  if (!P.disponible) $("#disponible").textContent = "Abierto a conversar";

  const mail = `mailto:${P.correo}`, tel = `tel:${P.telefonoLink}`;
  ["#quickMail", "#cMail"].forEach((s) => ($(s).href = mail));
  ["#quickTel", "#cTel"].forEach((s) => ($(s).href = tel));
  $("#cWa").href = `https://wa.me/${P.whatsapp}`;
  $("#cvLink").href = P.cv;

  $("#sobreMi").innerHTML = P.sobreMi.map((p) => `<p>${esc(p)}</p>`).join("");
  $("#stats").innerHTML = P.stats
    .map(
      (s, i) => `
      <div class="stat glass reveal" style="--d:${i * 90}ms">
        <strong><span data-count="${s.valor}">0</span>${esc(s.sufijo)}</strong>
        <span>${esc(s.etiqueta)}</span>
      </div>`
    )
    .join("");
  $("#socials").innerHTML = P.redes
    .map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.nombre)} ↗</a>`)
    .join("");
  $("#year").textContent = new Date().getFullYear();
}

/* ---------- Experiencia ---------- */
function renderExperiencia() {
  $("#timeline").innerHTML = EXPERIENCIA.map(
    (e, i) => `
    <article class="tl-item reveal" style="--d:${i * 80}ms">
      <div class="tl-dot"></div>
      <div class="tl-card glass glow-border">
        <div class="tl-top">
          <div class="tl-logo">${esc(e.empresa.charAt(0))}</div>
          <div>
            <h3>${esc(e.cargo)}</h3>
            <p class="tl-company">${esc(e.empresa)} <span>· ${esc(e.sector)}</span></p>
          </div>
          <span class="tl-period">${esc(e.periodo)}</span>
        </div>
        <p>${esc(e.descripcion)}</p>
        <ul>${e.logros.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
      </div>
    </article>`
  ).join("");
}

/* ---------- Mockups generados ---------- */
function mockup(p, big = false) {
  if (p.imagen) return `<img src="${esc(p.imagen)}" alt="${esc(p.titulo)}" loading="lazy" />`;
  const [c1, c2] = p.colores;
  const style = `--c1:${c1};--c2:${c2}`;
  if (p.tipo === "movil") {
    return `
    <div class="mock mock--phones" style="${style}">
      <div class="phone phone--back"><div class="ph-screen">
        <div class="ui-bar w60"></div><div class="ui-card"></div><div class="ui-bar w80"></div><div class="ui-bar w40"></div>
      </div></div>
      <div class="phone"><div class="ph-screen">
        <div class="ph-notch"></div>
        <div class="ui-hero"><div class="ui-bar w50 light"></div><div class="ui-big light"></div></div>
        <div class="ui-row"><span></span><span></span><span></span></div>
        <div class="ui-list"><i></i><i></i><i></i></div>
        <div class="ui-btn"></div>
      </div></div>
    </div>`;
  }
  if (p.tipo === "dashboard") {
    return `
    <div class="mock mock--browser" style="${style}">
      <div class="br-top"><i></i><i></i><i></i><span></span></div>
      <div class="br-body dash">
        <aside><b></b><b></b><b></b><b></b></aside>
        <div class="dash-main">
          <div class="kpis"><div></div><div></div><div></div></div>
          <div class="chart">${Array.from({ length: 12 }, (_, i) => `<span style="height:${25 + ((i * 37) % 70)}%"></span>`).join("")}</div>
          <div class="ui-bar w80"></div><div class="ui-bar w60"></div>
        </div>
      </div>
    </div>`;
  }
  return `
    <div class="mock mock--browser" style="${style}">
      <div class="br-top"><i></i><i></i><i></i><span></span></div>
      <div class="br-body">
        <div class="web-nav"><b></b><span></span><span></span><span></span></div>
        <div class="web-hero">
          <div><div class="ui-big light"></div><div class="ui-bar w80 light"></div><div class="ui-bar w60 light"></div><div class="ui-btn"></div></div>
          <div class="web-blob"></div>
        </div>
        <div class="web-cards"><div></div><div></div><div></div></div>
      </div>
    </div>`;
}

/* ---------- Proyectos ---------- */
let filtro = "Todos";
function renderFiltros() {
  const cats = ["Todos", ...new Set(PROYECTOS.map((p) => p.categoria))];
  $("#filters").innerHTML = cats
    .map((c) => `<button class="filter ${c === filtro ? "is-active" : ""}" data-f="${esc(c)}">${esc(c)}</button>`)
    .join("");
  $$(".filter").forEach((b) =>
    b.addEventListener("click", () => {
      filtro = b.dataset.f;
      $$(".filter").forEach((x) => x.classList.toggle("is-active", x === b));
      renderProyectos();
    })
  );
}

function renderProyectos() {
  const lista = PROYECTOS.map((p, i) => ({ ...p, i })).filter((p) => filtro === "Todos" || p.categoria === filtro);
  const grid = $("#projects");
  grid.innerHTML = lista
    .map(
      (p, k) => `
    <article class="project glass glow-border" data-i="${p.i}" style="--d:${k * 70}ms" tabindex="0">
      <div class="project__media">${mockup(p)}<span class="project__cat">${esc(p.categoria)}</span></div>
      <div class="project__info">
        <div class="project__meta"><span>${esc(p.empresa)}</span><span>${esc(p.anio)}</span></div>
        <h3>${esc(p.titulo)}</h3>
        <p>${esc(p.resumen)}</p>
        <div class="tags">${p.herramientas.map((h) => `<span>${esc(h)}</span>`).join("")}</div>
        <span class="project__more">Ver caso de estudio →</span>
      </div>
    </article>`
    )
    .join("");
  $$(".project", grid).forEach((card) => {
    requestAnimationFrame(() => card.classList.add("in"));
    card.addEventListener("click", () => abrirModal(+card.dataset.i));
    card.addEventListener("keydown", (e) => e.key === "Enter" && abrirModal(+card.dataset.i));
    tilt(card);
  });
}

/* ---------- Modal ---------- */
function abrirModal(i) {
  const p = PROYECTOS[i];
  $("#mMedia").innerHTML = mockup(p, true);
  $("#mBody").innerHTML = `
    <span class="eyebrow">${esc(p.categoria)} · ${esc(p.anio)}</span>
    <h3 id="mTitle">${esc(p.titulo)}</h3>
    <p class="m-company">${esc(p.empresa)} — <em>${esc(p.rol)}</em></p>
    <div class="m-blocks">
      <div><h4>El reto</h4><p>${esc(p.reto)}</p></div>
      <div><h4>La solución</h4><p>${esc(p.solucion)}</p></div>
      <div class="m-result"><h4>Resultado</h4><p>${esc(p.resultado)}</p></div>
    </div>
    <div class="tags">${p.herramientas.map((h) => `<span>${esc(h)}</span>`).join("")}</div>
    ${p.enlace && p.enlace !== "#" ? `<a class="btn btn--primary" href="${esc(p.enlace)}" target="_blank" rel="noopener">Ver proyecto completo ↗</a>` : ""}
  `;
  $("#modal").classList.add("is-open");
  $("#modal").setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function cerrarModal() {
  $("#modal").classList.remove("is-open");
  $("#modal").setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

/* ---------- Habilidades y proceso ---------- */
function renderHabilidades() {
  $("#skills").innerHTML = HABILIDADES.map(
    (g, i) => `
    <div class="skill glass glow-border reveal" style="--d:${i * 90}ms">
      <div class="skill__icon">${esc(g.icono)}</div>
      <h3>${esc(g.grupo)}</h3>
      <div class="tags">${g.items.map((s) => `<span>${esc(s)}</span>`).join("")}</div>
    </div>`
  ).join("");
  $("#process").innerHTML = PROCESO.map(
    (p, i) => `
    <div class="step reveal" style="--d:${i * 100}ms">
      <span class="step__num">0${i + 1}</span>
      <h4>${esc(p.paso)}</h4>
      <p>${esc(p.texto)}</p>
    </div>`
  ).join("");
}

/* ---------- Efectos ---------- */
function typing() {
  const el = $("#typing");
  const roles = PERFIL.roles;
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
        $$("[data-count]", e.target).forEach(contar);
        io.unobserve(e.target);
      }),
    { threshold: 0.15 }
  );
  $$(".reveal").forEach((el) => io.observe(el));
}

function contar(el) {
  const fin = +el.dataset.count, t0 = performance.now(), dur = 1600;
  (function step(t) {
    const k = Math.min(1, (t - t0) / dur);
    el.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  })(t0);
}

function tilt(card) {
  if (matchMedia("(hover: none)").matches) return;
  card.addEventListener("mousemove", (e) => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `perspective(900px) rotateX(${-y * 7}deg) rotateY(${x * 7}deg) translateY(-6px)`;
    card.style.setProperty("--mx", `${(x + 0.5) * 100}%`);
    card.style.setProperty("--my", `${(y + 0.5) * 100}%`);
  });
  card.addEventListener("mouseleave", () => (card.style.transform = ""));
}

function magnetic() {
  if (matchMedia("(hover: none)").matches) return;
  $$(".magnetic").forEach((b) => {
    b.addEventListener("mousemove", (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    b.addEventListener("mouseleave", () => (b.style.transform = ""));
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
  const navEl = $("#nav");
  const links = $$("#navLinks a[href^='#']");
  window.addEventListener("scroll", () => {
    navEl.classList.toggle("is-scrolled", scrollY > 30);
    let actual = "";
    $$("main section").forEach((s) => { if (scrollY >= s.offsetTop - 200) actual = s.id; });
    links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${actual}`));
  });
  $("#navToggle").addEventListener("click", () => navEl.classList.toggle("is-open"));
  links.forEach((a) => a.addEventListener("click", () => navEl.classList.remove("is-open")));
}

function copiar() {
  $("#copyMail").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(PERFIL.correo); } catch { /* sin permiso */ }
    const t = $("#toast");
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 1800);
  });
}

/* ---------- Init ---------- */
renderPerfil();
renderExperiencia();
renderFiltros();
renderProyectos();
renderHabilidades();
reveals();
typing();
magnetic();
cursorGlow();
nav();
copiar();
$$("[data-close]").forEach((b) => b.addEventListener("click", cerrarModal));
document.addEventListener("keydown", (e) => e.key === "Escape" && cerrarModal());
