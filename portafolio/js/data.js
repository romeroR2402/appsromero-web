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
  puesto: "Diseñador UX/UI en Ataskate",
  formacion: "Licenciado en Diseño Publicitario",
  escuela: "Instituto de Mercadotecnia y Publicidad · 2008 – 2011",
  cursos: [
    "Diplomado en Diseño Web (2017)",
    "Diseño Web Medio · 20 h (2015)",
    "Curso intensivo de HTML y CSS · 32 h (2015)",
    "Curso de WordPress · 16 h (2015)",
  ],
  certificaciones: ["HTML5 y CSS", "WordPress"],
  idiomas: ["Español (nativo)", "Inglés"],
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
  correo: "j.carlos8730@gmail.com",     // también recibe los mensajes del formulario
  whatsapp: "525660253036",              // solo números con lada
  whatsappTexto: "+52 56 6025 3036",     // como se muestra
  linkedin: "https://www.linkedin.com/in/juan-carlos-romero/",

  stats: [
    { valor: 15, sufijo: "+", etiqueta: "Años en diseño (desde 2010)" },
    { valor: 10, sufijo: "+", etiqueta: "Años en diseño web" },
    { valor: 5, sufijo: "", etiqueta: "Empresas" },
    { valor: "auto", sufijo: "", etiqueta: "Proyectos destacados" },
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
    empresa: "Ataskate",
    sigla: "AK", colores: ["#7c3aed", "#2563eb"], logo: "assets/logos/ataskate.webp",
    detalle: "Software para casas de empeño",
    periodo: "Jul 2022 — Actualidad",
    modalidad: "Jornada completa · Híbrido · México",
    descripcion: "Diseño de interfaces y lógica de sistema: sistema interno de empeño, punto de venta de sucursales y web/app para clientes. Prototipos con IA y trabajo directo con desarrolladores.",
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
  /* ---- Proyectos UX/UI independientes (Figma, 2024 – 2026) ---- */
  {
    titulo: "Doctor · Plataforma y chatbot para consultorios",
    anio: "2024 – 2026",
    logo: "", sigla: "DR",
    via: "Proyecto independiente",
    categoria: "Salud",
    descripcion: "Diseño UX/UI de una plataforma para doctores y de un chatbot con IA que atiende a los pacientes, con su propio design system.",
    etiquetas: ["UX/UI", "Design system", "Chatbot con IA", "Figma"],
    colores: ["#06b6d4", "#8b5cf6"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "VIVO · Plataforma fitness web y app",
    anio: "2024",
    logo: "", sigla: "VIVO",
    via: "Proyecto independiente",
    categoria: "Fitness",
    descripcion: "Web y app para un centro deportivo con flujos para socios, entrenadores y administradores: login y registro, alta de socios, home de usuario, panel del entrenador y programa de referidos (Parque Vivo). Incluye el Design System VIVO.",
    etiquetas: ["UX/UI", "App y web", "Design system", "Prototipado", "Figma"],
    colores: ["#7c3aed", "#22d3ee"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "Cashepay y QR Inteligente",
    anio: "2025",
    logo: "", sigla: "CP",
    via: "Proyecto independiente",
    categoria: "Fintech",
    descripcion: "Diseño de productos de pagos digitales y de un sistema de códigos QR inteligentes, con flujos cortos y pantallas claras de confirmación.",
    etiquetas: ["UX/UI", "Pagos", "QR", "Figma"],
    colores: ["#2563eb", "#7c3aed"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "Herramientas internas con IA",
    anio: "2025 – 2026",
    logo: "", sigla: "IA",
    via: "Proyecto independiente",
    categoria: "Herramientas internas",
    descripcion: "Diseño de un sistema de tickets, asignación de proyectos, gestión de tareas con IA y etiquetado de inventario de TI (Box IT Labels).",
    etiquetas: ["Product design", "Dashboards", "IA", "Figma"],
    colores: ["#4f46e5", "#a855f7"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "Chatbot con IA para negocios",
    anio: "2025",
    logo: "", sigla: "BOT",
    via: "Proyecto independiente",
    categoria: "Inteligencia artificial",
    descripcion: "Diseño de un chatbot con IA para atender clientes: flujos de conversación, respuestas guiadas y pantallas de configuración.",
    etiquetas: ["Diseño conversacional", "UX/UI", "IA", "Figma"],
    colores: ["#22d3ee", "#7c3aed"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "Einventiva · Plataforma educativa",
    anio: "2025",
    logo: "", sigla: "EI",
    via: "Proyecto independiente",
    categoria: "Educación",
    descripcion: "Diseño web de una plataforma educativa y de su versión para escuelas (School Einventiva), con mensajes distintos para alumnos e instituciones.",
    etiquetas: ["UX/UI", "Diseño web", "Educación en línea", "Figma"],
    colores: ["#a855f7", "#ec4899"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "Casa Mazatlán",
    anio: "2024",
    logo: "", sigla: "CM",
    via: "Proyecto independiente",
    categoria: "Hotelería",
    descripcion: "Sitio web y design system para una propiedad vacacional en Mazatlán, pensado para llevar al visitante a reservar o contactar.",
    etiquetas: ["UX/UI", "Diseño web", "Design system", "Figma"],
    colores: ["#f59e0b", "#ec4899"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "E-commerce mobile y propuestas web",
    anio: "2024",
    logo: "", sigla: "EC",
    via: "Proyecto independiente",
    categoria: "E-commerce",
    descripcion: "Landing de e-commerce mobile-first y propuestas web para marcas como Caffeine Project, Farja y Poliwin.",
    etiquetas: ["Mobile-first", "Landing page", "UI", "Figma"],
    colores: ["#9333ea", "#06b6d4"],
    imagen: "", alt: "", enlace: "",
  },
  /* ---- Proyectos anteriores ---- */
  {
    titulo: "PRS · Plataforma SICOSEL",
    anio: "2021 – 2022",
    logo: "", sigla: "PRS",
    via: "",
    categoria: "Privado",
    descripcion: "Diseño de la plataforma SICOSEL: gráfica base y estructura de páginas, implementada en Angular.",
    etiquetas: ["Diseño UI", "Gráfica base", "Angular"],
    colores: ["#4f46e5", "#06b6d4"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "Niños de Ahora",
    anio: "2021",
    logo: "", sigla: "NA",
    via: "",
    categoria: "Privado",
    descripcion: "Diseño UX de sitios web y automatización de procesos en CRM: formularios y flujos en HubSpot, Teachable y Zapier.",
    etiquetas: ["UX web", "HubSpot", "Zapier", "Teachable", "Figma"],
    colores: ["#06b6d4", "#8b5cf6"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "CONAGUA",
    anio: "2019 – 2020",
    logo: "assets/logos/conagua.webp", logoFondo: "claro", sigla: "CNA",
    via: "Vía INFOTEC",
    categoria: "Gobierno",
    descripcion: "Diseño UI y front-end para homologar la gráfica base en todas las plataformas de CONAGUA, tanto en sistemas nuevos como ya desarrollados, entre ellos el Sistema Integral de Recaudación y Fiscalización.",
    etiquetas: ["Diseño UI", "Gráfica base", "Bootstrap", "Sistemas institucionales"],
    colores: ["#2563eb", "#7c3aed"],
    imagen: "assets/proyectos/conagua-sirf.webp",
    alt: "Pantalla de Norma Mexicana en el sistema de CONAGUA, con la gráfica base de Gobierno de México",
    enlace: "",
  },
  {
    titulo: "PepsiCo de México",
    anio: "2016 – 2017",
    logo: "assets/logos/pepsico.webp", logoFondo: "claro", sigla: "PEP",
    via: "",
    categoria: "Privado",
    descripcion: "Diseño de la intranet para todas las embotelladoras y de revistas interactivas internas.",
    etiquetas: ["Intranet", "Revistas interactivas", "InDesign"],
    colores: ["#2563eb", "#22d3ee"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "CAPUFE",
    anio: "2016 – 2017",
    logo: "assets/logos/capufe.webp", logoFondo: "claro", sigla: "CF",
    via: "",
    categoria: "Gobierno",
    descripcion: "Diseño de 3 portales internos del área de STI para información y documentación, e imagen corporativa para comunicación interna, incluidas sesiones de fotos del personal.",
    etiquetas: ["Intranet", "Imagen corporativa", "Fotografía"],
    colores: ["#7c3aed", "#06b6d4"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "Mexicanos Activos",
    anio: "2015 – 2016",
    logo: "", sigla: "MXA",
    via: "",
    categoria: "Privado",
    descripcion: "Rediseño del portal en SharePoint con ilustraciones especializadas en deporte y una interfaz pensada para cada tema, más diseño semanal para redes sociales.",
    etiquetas: ["Rediseño web", "SharePoint", "Ilustración", "Redes sociales"],
    colores: ["#9333ea", "#22d3ee"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "C&A Systems",
    anio: "2013 – 2019",
    logo: "", sigla: "C&A",
    via: "",
    categoria: "Privado",
    descripcion: "Identidad corporativa durante 6 años: proyectos internos y externos, eventos, banners, papelería, fotografía, video y modelado 3D.",
    etiquetas: ["Identidad corporativa", "Impreso y digital", "Video y 3D"],
    colores: ["#a855f7", "#6366f1"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "STPS · Observatorio de la Productividad",
    anio: "2013 – 2014",
    logo: "assets/logos/stps.webp", logoFondo: "claro", sigla: "STPS",
    via: "",
    categoria: "Gobierno",
    descripcion: "Diseño de la nueva estructura del portal del Observatorio de la Productividad Laboral, con secciones interactivas y dinámicas.",
    etiquetas: ["Arquitectura de información", "Diseño web", "Interactividad"],
    colores: ["#4f46e5", "#a855f7"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "FONDICT – CNSNS",
    anio: "2013",
    logo: "assets/logos/cnsns.webp", logoFondo: "claro", sigla: "CN",
    via: "",
    categoria: "Gobierno",
    descripcion: "Estrategia visual y UX para implementar la firma electrónica avanzada y la gestión documental.",
    etiquetas: ["UX", "Estrategia visual", "Firma electrónica"],
    colores: ["#4f46e5", "#a855f7"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "Pizá Abogados",
    anio: "",
    logo: "assets/logos/piza.webp", logoFondo: "oscuro", sigla: "PA",
    via: "",
    categoria: "Privado",
    descripcion: "Rediseño UX/UI y de la estructura del portal bilingüe para clientes nacionales e internacionales.",
    etiquetas: ["Rediseño UX/UI", "Portal bilingüe"],
    colores: ["#9333ea", "#3b82f6"],
    imagen: "", alt: "", enlace: "",
  },
  {
    titulo: "México Calidad Suprema",
    anio: "",
    logo: "", sigla: "MCS",
    via: "",
    categoria: "Educación",
    descripcion: "Interfaces educativas en Moodle para emprendedores rurales de pesca y ganadería, y diseño de interfaz para los sistemas SICAPEM, COMPRAMEX y SICOPA.",
    etiquetas: ["Moodle", "UI educativa", "Sistemas internos"],
    colores: ["#2563eb", "#22d3ee"],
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
    items: ["WordPress", "Joomla!", "Moodle", "SharePoint", "Intranets corporativas"],
  },
  {
    grupo: "Automatización y CRM",
    icono: "⟳",
    items: ["HubSpot", "Zapier", "Teachable"],
  },
  {
    grupo: "Diseño gráfico y multimedia",
    icono: "◇",
    items: ["Adobe Photoshop", "Adobe Illustrator", "Adobe InDesign", "After Effects", "Diseño de impresión", "Maquetación editorial", "Diseño de imagen", "Sony Vegas Video", "Maya (modelado 3D)", "Fotografía y video"],
  },
];
