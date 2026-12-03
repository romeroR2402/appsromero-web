/* =========================================================
   📝 TU CONTENIDO — edita SOLO este archivo
   Todo el portafolio se genera a partir de estos datos.
   ========================================================= */

const PERFIL = {
  nombre: "Tu Nombre",
  apellido: "Apellido",
  iniciales: "TN",
  rol: "Diseñador UX/UI",
  // Frases que se escriben solas en la portada
  roles: [
    "Diseñador UX/UI",
    "Product Designer",
    "Creador de Design Systems",
    "Investigador de usuarios",
  ],
  ubicacion: "Ciudad, País",
  disponible: true,
  // Reemplaza por tu foto: assets/perfil.jpg (cuadrada, mín. 600×600)
  foto: "assets/perfil.svg",
  bio:
    "Diseño experiencias digitales claras, humanas y medibles. Convierto problemas complejos en productos simples que la gente disfruta usar — desde la investigación hasta el último píxel.",
  sobreMi: [
    "Soy diseñador UX/UI con experiencia creando productos digitales para empresas de distintos sectores. Mi enfoque combina investigación con usuarios, estrategia de producto y un diseño visual cuidado al detalle.",
    "Me apasiona construir sistemas de diseño escalables, prototipos de alta fidelidad y colaborar de cerca con equipos de desarrollo y negocio para llevar las ideas a producción.",
  ],

  // ☎️ Contacto
  telefono: "+00 000 000 0000",        // como se muestra
  telefonoLink: "+000000000000",       // solo dígitos con +, para llamar
  whatsapp: "000000000000",            // solo dígitos, sin +
  correo: "tucorreo@ejemplo.com",
  cv: "#",                             // enlace a tu CV en PDF

  redes: [
    { nombre: "LinkedIn", url: "#" },
    { nombre: "Behance", url: "#" },
    { nombre: "Dribbble", url: "#" },
    { nombre: "Instagram", url: "#" },
  ],

  stats: [
    { valor: 5, sufijo: "+", etiqueta: "Años de experiencia" },
    { valor: 40, sufijo: "+", etiqueta: "Proyectos entregados" },
    { valor: 8, sufijo: "", etiqueta: "Empresas y clientes" },
    { valor: 120, sufijo: "k", etiqueta: "Usuarios impactados" },
  ],
};

/* 💼 EXPERIENCIA — de la más reciente a la más antigua */
const EXPERIENCIA = [
  {
    empresa: "Empresa Actual",
    sector: "Fintech",
    cargo: "Senior Product Designer",
    periodo: "2024 — Presente",
    descripcion:
      "Lidero el diseño de la app móvil y el design system. Trabajo con producto e ingeniería en squads ágiles.",
    logros: [
      "Rediseño del onboarding: +32% de conversión",
      "Design system con 120+ componentes en Figma",
      "Mentoría a 3 diseñadores junior",
    ],
  },
  {
    empresa: "Empresa Anterior",
    sector: "E-commerce",
    cargo: "UX/UI Designer",
    periodo: "2022 — 2024",
    descripcion:
      "Diseño end-to-end de flujos de compra, checkout y panel de vendedores.",
    logros: [
      "Checkout simplificado: −18% abandono de carrito",
      "Programa de pruebas de usabilidad mensuales",
    ],
  },
  {
    empresa: "Agencia Digital",
    sector: "Agencia",
    cargo: "UI Designer",
    periodo: "2020 — 2022",
    descripcion:
      "Sitios web, landing pages y apps para clientes de salud, educación y retail.",
    logros: ["+25 proyectos entregados", "Premio interno a mejor UI 2021"],
  },
  {
    empresa: "Freelance",
    sector: "Independiente",
    cargo: "Diseñador UX/UI",
    periodo: "2019 — Presente",
    descripcion:
      "Branding digital, prototipos y MVPs para startups y emprendedores.",
    logros: ["Clientes en 4 países"],
  },
];

/* 🎨 PROYECTOS
   tipo: "movil" | "web" | "dashboard"  → define el mockup automático
   imagen: ruta a tu captura real (ej. "assets/proyectos/app-banco.jpg").
           Si la dejas vacía se muestra un mockup generado.
   colores: degradado del mockup [color1, color2]                        */
const PROYECTOS = [
  {
    titulo: "Banca Móvil Nova",
    empresa: "Empresa Actual",
    anio: "2025",
    categoria: "App Móvil",
    tipo: "movil",
    colores: ["#7c3aed", "#2563eb"],
    imagen: "",
    resumen: "Rediseño completo de la app bancaria con foco en onboarding y transferencias.",
    rol: "Lead UX/UI · Research · Design System",
    reto: "El 60% de los usuarios abandonaba el registro antes de verificar su identidad.",
    solucion: "Onboarding progresivo en 4 pasos, validación en tiempo real y lenguaje claro.",
    resultado: "+32% de registros completados y +1.2 puntos en la calificación de la tienda.",
    herramientas: ["Figma", "Maze", "Protopie"],
    enlace: "#",
  },
  {
    titulo: "Checkout Express",
    empresa: "Empresa Anterior",
    anio: "2023",
    categoria: "Web",
    tipo: "web",
    colores: ["#9333ea", "#06b6d4"],
    imagen: "",
    resumen: "Checkout de una sola página para un marketplace con millones de visitas.",
    rol: "UX/UI Designer",
    reto: "Proceso de pago largo y confuso con alto abandono.",
    solucion: "Checkout en una sola vista, autocompletado y métodos de pago guardados.",
    resultado: "−18% de abandono de carrito en 3 meses.",
    herramientas: ["Figma", "Hotjar", "Google Analytics"],
    enlace: "#",
  },
  {
    titulo: "Panel de Analítica",
    empresa: "Empresa Actual",
    anio: "2024",
    categoria: "Dashboard",
    tipo: "dashboard",
    colores: ["#4f46e5", "#a855f7"],
    imagen: "",
    resumen: "Dashboard de métricas en tiempo real para equipos de operaciones.",
    rol: "Product Designer",
    reto: "Datos dispersos en 5 herramientas distintas.",
    solucion: "Vista unificada con widgets personalizables y alertas inteligentes.",
    resultado: "Reducción del 40% en tiempo de reporte semanal.",
    herramientas: ["Figma", "FigJam", "Notion"],
    enlace: "#",
  },
  {
    titulo: "Design System Orbit",
    empresa: "Empresa Actual",
    anio: "2024",
    categoria: "Design System",
    tipo: "web",
    colores: ["#2563eb", "#7c3aed"],
    imagen: "",
    resumen: "Sistema de diseño multiplataforma con tokens, componentes y documentación.",
    rol: "Design System Lead",
    reto: "Inconsistencias visuales entre 3 productos y 4 equipos.",
    solucion: "Tokens de diseño, librería de componentes y guías de uso.",
    resultado: "50% menos tiempo de handoff a desarrollo.",
    herramientas: ["Figma", "Tokens Studio", "Storybook"],
    enlace: "#",
  },
  {
    titulo: "App de Salud Vital",
    empresa: "Agencia Digital",
    anio: "2022",
    categoria: "App Móvil",
    tipo: "movil",
    colores: ["#06b6d4", "#8b5cf6"],
    imagen: "",
    resumen: "App para agendar citas médicas y seguir tratamientos.",
    rol: "UI Designer",
    reto: "Usuarios mayores con baja alfabetización digital.",
    solucion: "Interfaz accesible, tipografía grande y flujos guiados.",
    resultado: "4.7★ en tiendas y 20k descargas el primer mes.",
    herramientas: ["Figma", "Illustrator"],
    enlace: "#",
  },
  {
    titulo: "Landing EduTech",
    empresa: "Freelance",
    anio: "2021",
    categoria: "Web",
    tipo: "web",
    colores: ["#a855f7", "#ec4899"],
    imagen: "",
    resumen: "Landing page de lanzamiento para una plataforma de cursos online.",
    rol: "UX/UI + Dirección de arte",
    reto: "Comunicar una propuesta de valor compleja en segundos.",
    solucion: "Narrativa visual por secciones, microinteracciones y CTA claros.",
    resultado: "Tasa de conversión del 6.4% en el lanzamiento.",
    herramientas: ["Figma", "Framer", "Photoshop"],
    enlace: "#",
  },
];

/* 🧠 HABILIDADES */
const HABILIDADES = [
  {
    grupo: "UX",
    icono: "◎",
    items: ["User Research", "Entrevistas", "Arquitectura de información", "User Flows", "Wireframing", "Pruebas de usabilidad"],
  },
  {
    grupo: "UI",
    icono: "◇",
    items: ["Diseño visual", "Design Systems", "Prototipado", "Microinteracciones", "Accesibilidad (WCAG)", "Responsive"],
  },
  {
    grupo: "Herramientas",
    icono: "⬡",
    items: ["Figma", "FigJam", "Adobe XD", "Illustrator", "Photoshop", "Protopie", "Framer", "Maze"],
  },
  {
    grupo: "Colaboración",
    icono: "✦",
    items: ["Scrum / Agile", "Design Thinking", "Handoff a desarrollo", "Workshops", "Notion", "Jira"],
  },
];

/* 🔁 PROCESO DE DISEÑO */
const PROCESO = [
  { paso: "Descubrir", texto: "Entrevistas, análisis de competencia y datos para entender el problema real." },
  { paso: "Definir", texto: "Personas, journey maps y objetivos medibles del producto." },
  { paso: "Idear", texto: "Flujos, wireframes y exploración de soluciones con el equipo." },
  { paso: "Prototipar", texto: "UI de alta fidelidad y prototipos interactivos listos para probar." },
  { paso: "Validar", texto: "Pruebas con usuarios, métricas e iteración continua." },
];
