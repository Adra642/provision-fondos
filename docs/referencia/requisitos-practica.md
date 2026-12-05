
La práctica consiste en construir una aplicación web interactiva de funcionalidad completa, con un diseño modular en el cliente (SPA con TypeScript nativo) y un backend independiente, respaldados por una base de datos real y una estrategia rigurosa de pruebas automáticas.
2. Requisitos Técnicos y Funcionales
A. Funcionalidad y Arquitectura de la Aplicación

- Gestión de Usuarios y Roles: Sistema completo de registro, inicio de sesión, roles diferenciados (Administrador y Usuario estándar) y control estricto de permisos.
- Navegación SPA (Single Page Application): El frontend debe gestionarse como una SPA pura (sin recargas de página completas, manejando el enrutamiento interno mediante la API del navegador, History API o un router personalizado).
- Frontend: Desarrollado utilizando JavaScript/TypeScript nativo (Vanilla JS/TS). Se permite el uso de librerías y frameworks de diseño CSS para la interfaz (como Tailwind CSS o Bootstrap), pero la lógica de componentes y el enrutamiento deben implementarse de forma nativa.
- Backend y Base de Datos:
- El backend puede implementarse en el lenguaje y framework de libre elección del equipo (Node.js/Express, Python/FastAPI, Go, Java, etc.).
- La persistencia debe realizarse mediante una Base de Datos (SQL o NoSQL) debidamente conectada.
B. Pruebas Automáticas (Testing)
La calidad del software se validará mediante una cobertura de tests completa:

- Tests Unitarios: Obligatorios tanto en el backend como en el frontend (ej. usando Jest, Vitest o herramientas nativas).
- Tests End-to-End (E2E): Pruebas automatizadas del lado del cliente que certifiquen el correcto funcionamiento de los flujos de usuario (ej. usando Playwright o Cypress).
- Criterio: Se deben probar todas las funcionalidades clave de la aplicación.
C. Metodología "Vibe Coding" y Trazabilidad
El proyecto debe concebirse y desarrollarse con asistentes de programación por IA (como GitHub Copilot, Cursor, Windsurf, Antigravity, etc.).

- Documentación del proceso: Los equipos deben registrar, documentar y explicar el proceso seguido, los prompts utilizados y los ficheros de instrucciones empleados (por ejemplo, archivos de configuración tipo .cursorrules, system prompts o directrices personalizadas) durante la creación de la aplicación.
D. Repositorio y Despliegue (Deployment)

- GitHub: El código fuente completo debe estar alojado en un repositorio público o privado en GitHub.
- Despliegue integral: Tanto la Base de datos, como el Backend y el Frontend deben estar desplegados y accesibles públicamente en servicios cloud (ej. Render, Vercel, Railway, Supabase, Fly.io, etc.).
- Documentación (README.md): El repositorio debe incluir un manual técnico en el README.md que detalle:
1. Descripción general de la aplicación y sus características.
2. Guía paso a paso para la configuración y despliegue en entorno local.
3. Las URLs públicas de despliegue en producción de cada componente.
4. Una sección dedicada a explicar el proceso de Vibe Coding y los prompts/ficheros de instrucciones clave utilizados.
3. Puntos Opcionales (Para Subir Nota)
Los equipos que deseen optar a la máxima calificación podrán implementar una o varias de las siguientes mejoras avanzadas:

1. Autenticación OAuth2 con Proveedor Externo: Integración de inicio de sesión social (Google, GitHub, etc.).
2. Servidor de Autenticación Propio: Implementación de un servidor OAuth2/OIDC propio para gestionar la emisión y validación de tokens.
3. Funcionalidad basada en IA: Incorporación de capacidades inteligentes en la app (por ejemplo: asistente virtual de orientación al cliente, moderación automática de contenidos en foros mediante LLMs, o un chat interactivo de consulta en sustitución de formularios estáticos).
4. Fecha y Estructura de la Exposición

- Fecha de Exposición: 11 de diciembre
Cada equipo defenderá su proyecto de forma coral ante la clase y el profesor (duración estimada entre 50 y 120 minutos por equipo). La exposición se estructurará obligatoriamente abordando los siguientes puntos:

- Demo en vivo: Demostración práctica de la funcionalidad completa de la aplicación (roles, flujos de usuario, seguridad).
- Despliegue local y Testing: Puesta en marcha rápida en local y ejecución de los tests unitarios y E2E para demostrar que la aplicación supera las pruebas de calidad.
- Stack tecnológico y Arquitectura: Explicación de los lenguajes, librerías, frameworks y bases de datos elegidos, así como el diseño de la arquitectura del sistema.
- Proceso de Vibe Coding y Prompts: Explicación detallada de cómo se ha trabajado con las herramientas de IA, mostrando los prompts clave, la estrategia de desarrollo asistido y los ficheros de instrucciones utilizados.
- Deep-dive individual: Cada alumno del equipo elegirá una funcionalidad original o compleja del proyecto y la explicará en detalle (aprox. 5 minutos por estudiante).
