/* =========================================================
   📝 CONTENIDO DEL PORTAFOLIO — edita SOLO este archivo
   ========================================================= */

const PERFIL = {
  nombre: "Juan Carlos",
  apellido: "Romero Solís",
  apodo: "Charly",
  iniciales: "JC",
  titulo: "Diseñador UX/UI | Interfaces web y prototipado con IA",
  // Frases que se escriben solas en la portada
  roles: ["Interfaces web claras", "Prototipos funcionales con IA", "Diseño listo para desarrollo", "Experiencia de usuario"],
  ubicacion: "Ciudad de México, México",
  puesto: "Diseñador UX/UI en Multiapoyo – Casa de Empeño",
  formacion: "Licenciado en Diseño Publicitario",
  disponible: true,

  // 📷 Foto de perfil (cuadrada, mín. 600×600). Para cambiarla, reemplaza assets/perfil.webp
  foto: "assets/perfil.webp",

  // Frase corta de valor (portada)
  valor:
    "Diseño experiencias digitales claras, fáciles de usar y listas para desarrollarse. Uso IA para pasar de la idea al prototipo funcional en menos tiempo.",

  sobreMi: [
    "Diseño experiencias digitales claras, fáciles de usar y listas para desarrollarse. Combino más de 10 años de experiencia en diseño web con inteligencia artificial para pasar de la idea al prototipo funcional en menos tiempo.",
    "He trabajado con dependencias de gobierno, despachos y empresas privadas en todo el proceso: experiencia de usuario, diseño de interfaces, identidad visual y automatización.",
  ],

  // ☎️ Contacto (los mismos datos que usa www.appsromero.com)
  correo: "romerorayo2402@gmail.com",   // también recibe los mensajes del formulario
  whatsapp: "525521532208",              // solo números con lada
  whatsappTexto: "+52 55 2153 2208",     // como se muestra
  linkedin: "https://www.linkedin.com/in/juan-carlos-romero-1b2497358/",

  stats: [
    { valor: 15, sufijo: "+", etiqueta: "Años en diseño (desde 2010)" },
    { valor: 10, sufijo: "+", etiqueta: "Años en diseño web" },
    { valor: 5, sufijo: "", etiqueta: "Empresas" },
    { valor: 7, sufijo: "", etiqueta: "Proyectos destacados" },
  ],
};

/* 🛠️ QUÉ HAGO */
const SERVICIOS = [
  { icono: "◎", titulo: "Diseño UX/UI", texto: "Flujos de usuario, diseño de interfaces y consistencia visual." },
  { icono: "✦", titulo: "Prototipado con IA", texto: "Uso Claude para crear prototipos funcionales, validar ideas rápido y acelerar entregas." },
  { icono: "▦", titulo: "Plataformas", texto: "WordPress, Moodle e intranets corporativas." },
  { icono: "⟳", titulo: "Automatización y CRM", texto: "HubSpot, Zapier y Teachable." },
  { icono: "◇", titulo: "Diseño visual", texto: "Photoshop, Illustrator, InDesign, video y modelado 3D." },
  { icono: "</>", titulo: "Conocimientos de código", texto: "Conozco lo básico de HTML5, CSS y JavaScript, y he trabajado con Bootstrap y Angular. Me ayuda a diseñar pensando en cómo se va a construir." },
];

/* 💼 EXPERIENCIA — de la más reciente a la más antigua */
const EXPERIENCIA = [
  {
    cargo: "Diseñador UX/UI",
    empresa: "Multiapoyo",
    sigla: "MA", colores: ["#7c3aed", "#2563eb"], logo: "",
    detalle: "Casa de Empeño",
    periodo: "Jul 2022 — Actualidad",
    modalidad: "Jornada completa · Híbrido · México",
    descripcion: "Diseño de interfaces y lógica de sistema.",
    herramientas: ["Figma", "Adobe XD", "Photoshop", "Illustrator", "Claude Code"],
  },
  {
    cargo: "Diseñador gráfico de páginas web",
    empresa: "INFOTEC",
    sigla: "IN", colores: ["#2563eb", "#06b6d4"], logo: "",
    detalle: "Centro de Investigación e Innovación en TIC",
    periodo: "Jul 2019 — Ene 2022",
    modalidad: "Jornada completa · Híbrido · Ciudad de México",
    descripcion: "Diseño UX de plataformas de gobierno e implementación en código HTML y Angular.",
    herramientas: ["Figma", "Visual Studio", "HTML5", "AngularJS"],
  },
  {
    cargo: "Diseñador de páginas web",
    empresa: "C&A Systems",
    sigla: "C&A", colores: ["#a855f7", "#6366f1"], logo: "",
    detalle: "S.A. de C.V.",
    periodo: "Ene 2013 — Jun 2019",
    modalidad: "Jornada completa · Presencial · Ciudad de México",
    descripcion: "Diseño para publicidad y marketing digital, y diseño de aplicaciones web y sistemas corporativos.",
    herramientas: ["Photoshop", "Illustrator", "InDesign", "HTML", "CSS", "Maya"],
  },
  {
    cargo: "Diseñador gráfico de páginas web",
    empresa: "Innovasoft",
    sigla: "IS", colores: ["#4f46e5", "#22d3ee"], logo: "",
    detalle: "",
    periodo: "Ago 2011 — Jul 2012",
    modalidad: "Jornada completa · Presencial · México",
    descripcion: "Diseño web en Joomla.",
    herramientas: ["Photoshop", "Illustrator", "Joomla"],
  },
  {
    cargo: "Diseñador gráfico",
    empresa: "4D Agency",
    sigla: "4D", colores: ["#9333ea", "#ec4899"], logo: "",
    detalle: "",
    periodo: "Feb 2010 — Ago 2011",
    modalidad: "Jornada completa · Presencial · México",
    descripcion: "Diseño de imagen publicitaria.",
    herramientas: ["Sony Vegas Video", "Diseño de imagen"],
  },
];

/* 🎨 PROYECTOS DESTACADOS
   logo:   logotipo del cliente (fondo transparente). logoFondo: "claro" u "oscuro".
           Sin logo = se dibuja una marca con la sigla y los colores.
   imagen: ruta a la captura del proyecto, p. ej. "assets/proyectos/conagua.jpg"
           (horizontal, 1600×1000 recomendado). Vacía = se muestra el logo o la marca.
   alt:    descripción de la imagen para lectores de pantalla.
   enlace: sitio o caso de estudio (opcional).                                   */
const PROYECTOS = [
  {
    titulo: "CONAGUA",
    logo: "assets/logos/conagua.webp", logoFondo: "claro", sigla: "CNA",
    via: "Vía INFOTEC",
    categoria: "Gobierno",
    descripcion: "Diseño UI y front-end de interfaces unificadas para sistemas institucionales.",
    etiquetas: ["Diseño UI", "Front-end", "Sistemas institucionales"],
    colores: ["#2563eb", "#7c3aed"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "CAPUFE",
    logo: "assets/logos/capufe.webp", logoFondo: "claro", sigla: "CF",
    via: "",
    categoria: "Gobierno",
    descripcion: "Intranet corporativa y branding para comunicación interna.",
    etiquetas: ["Intranet", "Branding", "Comunicación interna"],
    colores: ["#7c3aed", "#06b6d4"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "FONDICT – CNSNS",
    logo: "assets/logos/cnsns.webp", logoFondo: "claro", sigla: "CN",
    via: "",
    categoria: "Gobierno",
    descripcion: "Estrategia visual y UX para la adopción de firma electrónica y gestión documental.",
    etiquetas: ["UX", "Estrategia visual", "Firma electrónica"],
    colores: ["#4f46e5", "#a855f7"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "Pizá Abogados",
    logo: "assets/logos/piza.webp", logoFondo: "oscuro", sigla: "PA",
    via: "",
    categoria: "Privado",
    descripcion: "Rediseño UX/UI del portal bilingüe para clientes nacionales e internacionales.",
    etiquetas: ["Rediseño UX/UI", "Portal bilingüe"],
    colores: ["#9333ea", "#3b82f6"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "Niños de Ahora",
    logo: "", sigla: "NA",
    via: "",
    categoria: "Privado",
    descripcion: "Diseño UX de sitios web y automatización de procesos en CRM.",
    etiquetas: ["UX web", "CRM", "Automatización"],
    colores: ["#06b6d4", "#8b5cf6"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "México Calidad Suprema",
    logo: "", sigla: "MCS",
    via: "",
    categoria: "Educación",
    descripcion: "Interfaces educativas en Moodle para emprendedores rurales de pesca y ganadería.",
    etiquetas: ["Moodle", "UI educativa"],
    colores: ["#2563eb", "#22d3ee"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "C&A Systems",
    logo: "", sigla: "C&A",
    via: "",
    categoria: "Privado",
    descripcion: "Identidad corporativa, material digital e impreso, fotografía y video.",
    etiquetas: ["Identidad corporativa", "Impreso y digital", "Foto y video"],
    colores: ["#a855f7", "#6366f1"],
    imagen: "", alt: "", enlace: "",
  },
];

/* 🧠 HABILIDADES */
const HABILIDADES = [
  {
    grupo: "UX/UI e IA",
    icono: "◎",
    items: ["Prototipos de interfaces de usuario", "Front en interfaces por IA", "Claude Code / diseño de aplicaciones", "Figma", "Adobe XD"],
  },
  {
    grupo: "Conocimientos de código (básico)",
    icono: "</>",
    items: ["HTML", "HTML5", "CSS", "Materialize CSS", "Bootstrap", "JavaScript", "AngularJS", "Visual Studio"],
  },
  {
    grupo: "Plataformas / CMS",
    icono: "▦",
    items: ["WordPress", "Joomla!", "Moodle", "Intranets corporativas"],
  },
  {
    grupo: "Automatización y CRM",
    icono: "⟳",
    items: ["HubSpot", "Zapier", "Teachable"],
  },
  {
    grupo: "Diseño gráfico y multimedia",
    icono: "◇",
    items: ["Adobe Photoshop", "Adobe Illustrator", "Adobe InDesign", "Diseño de imagen", "Sony Vegas Video", "Maya (modelado 3D)", "Fotografía y video"],
  },
];
