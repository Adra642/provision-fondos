# Registro de prompts y decisiones

## Planificación (4 y 5 de diciembre, asistente Claude)

- Definición de requisitos mediante preguntas y respuestas.
- Decisiones: Bun, Vite, Zod, Biome, Prisma, Playwright, Vercel/Render/Supabase.
- Negocio: sin reserva de presupuesto; solo el responsable de área rechaza solicitudes; los responsables no crean solicitudes; Supabase Auth guarda las contraseñas.

## Desarrollo

El hook de `.claude/hooks/log-prompt.ts` añade aquí cada prompt. Revisa que no contengan secretos antes de cada commit.

### 2026-12-05T17:03:50.659Z

> <pasted_content id="74a8">
> # Prompt de planificación (Claude Code, modo plan)
>
> > Lee CLAUDE.md, docs/dominio.md, docs/plan.md, docs/prompts/fases.md y los dos archivos de docs/referencia/. No escribas código todavía.
> >
> > Crea un plan de implementación detallado para entregar el 11 de diciembre de 2026, con un solo desarrollador. Para cada fase indica: tareas en orden, archivos que se crean, pruebas, criterios de aceptación, pasos manuales que debo hacer yo y estimación de horas.
> >
> > Precedencia: los requisitos de la práctica son obligatorios; para las reglas de negocio manda docs/dominio.md sobre proceso-original.md. Señala contradicciones, huecos, supuestos y riesgos, y pregúntame antes de decidirlos. Comprueba que todos los requisitos de la práctica quedan cubiertos.
> >
> > Cuando apruebe el plan, guárdalo en docs/plan-implementacion.md y no empieces a implementar hasta que te lo pida.
> > </pasted_content id="74a8">
>

### 2026-12-05T18:02:06.199Z

> empieza la Fase 0 los 2 cosas finales estan bien

### 2026-12-05T18:14:14.487Z

> typescript version is fine, about the docs make the necessary changes according the questions, the skills files are fine add them to the repo, ask me more questions if needed, if not make commits and open a pr and merge it to main in this gh repo git@github.com:Adra642/provision-fondos.git, there is a commit in main but that are not important, override if needed
