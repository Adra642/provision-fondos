/** Spanish UI strings. Every visible text lives here. */
export const es = {
  app: {
    title: 'Provisión de fondos',
    subtitle: 'Anticipos de gastos y liquidaciones',
  },
  common: {
    loading: 'Cargando…',
    retry: 'Reintentar',
    signOut: 'Cerrar sesión',
    backHome: 'Volver al inicio',
  },
  nav: {
    home: 'Inicio',
    requests: 'Solicitudes',
    settlements: 'Liquidaciones',
    inbox: 'Bandeja',
    reports: 'Consultas',
    admin: 'Administración',
  },
  roles: {
    GENERAL: 'Usuario General',
    AREA_MANAGER: 'Responsable de Área',
    CONTROL: 'Control de Gestión',
    TREASURY: 'Pagaduría',
    ADMIN: 'Administrador',
    PENDING: 'Pendiente de alta',
  },
  login: {
    title: 'Iniciar sesión',
    email: 'Correo electrónico',
    password: 'Contraseña',
    submit: 'Entrar',
    google: 'Continuar con Google',
    github: 'Continuar con GitHub',
    or: 'o',
    noAccount: '¿No tienes cuenta?',
    registerLink: 'Regístrate',
  },
  register: {
    title: 'Crear cuenta',
    email: 'Correo electrónico',
    password: 'Contraseña (mínimo 8 caracteres)',
    confirm: 'Repite la contraseña',
    submit: 'Registrarme',
    haveAccount: '¿Ya tienes cuenta?',
    loginLink: 'Inicia sesión',
    checkEmail:
      'Te hemos enviado un correo para confirmar tu cuenta. Confírmala y vuelve a iniciar sesión.',
  },
  authErrors: {
    invalid_credentials: 'Correo o contraseña incorrectos.',
    email_not_confirmed: 'Debes confirmar tu correo antes de entrar.',
    weak_password: 'La contraseña es demasiado débil.',
    already_registered: 'Ya existe una cuenta con ese correo.',
    unknown: 'No se pudo completar la operación. Inténtalo de nuevo.',
  },
  validation: {
    emailRequired: 'Escribe un correo electrónico válido.',
    passwordRequired: 'Escribe la contraseña.',
    passwordShort: 'La contraseña debe tener al menos 8 caracteres.',
    passwordMismatch: 'Las contraseñas no coinciden.',
  },
  pending: {
    title: 'Pendiente de alta',
    body: 'Tu cuenta está creada, pero todavía no tienes departamento. Un administrador debe completar tu alta; vuelve a entrar cuando lo haya hecho.',
  },
  inactive: {
    title: 'Cuenta inactiva',
    body: 'Tu cuenta está dada de baja. Contacta con un administrador si crees que es un error.',
  },
  home: {
    welcome: 'Bienvenido',
    department: 'Departamento',
    yourRoles: 'Tus roles',
    soon: 'Las funciones de solicitudes y liquidaciones estarán disponibles en las siguientes fases.',
  },
  forbidden: {
    title: 'Sin acceso',
    body: 'No tienes permiso para ver esta pantalla.',
  },
  notFound: {
    title: 'Página no encontrada',
    body: 'La dirección no existe.',
  },
  sessionError: {
    title: 'No se pudo cargar tu perfil',
    network:
      'No hay conexión con el servidor. Puede estar despertando; espera unos segundos y reintenta.',
    conflict: 'Ese correo ya está asociado a otra cuenta de acceso.',
    server: 'El servidor respondió con un error.',
  },
} as const;
