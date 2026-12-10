# 0023. Recuperación de contraseña por la propia persona

Fecha: 2026-12-10. Estado: aceptada.

## Contexto

Que el Administrador asignara contraseñas le permitía entrar como otra persona.

## Decisión

Nadie cambia la contraseña de otro. Desde el inicio de sesión, «¿Olvidaste tu contraseña?» envía un enlace de Supabase Auth que lleva a `/nueva-clave`. La respuesta no revela si el correo tiene cuenta. Mínimo 8 caracteres, como en el registro.

## Configuración necesaria en Supabase

- Añadir `<URL de la web>/nueva-clave` a las URL de redirección permitidas (Authentication → URL Configuration).
- Para enviar a cualquier correo hace falta un SMTP propio: el de serie está muy limitado.

## Consecuencias

El correo lo envía Supabase Auth, no la aplicación (dominio §7 sigue igual).
