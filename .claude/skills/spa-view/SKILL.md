---

name: spa-view
description: Use when creating or changing a view or component in the vanilla TypeScript SPA.
---

- A view is a function that renders into a container and returns a cleanup function.
- Navigate with the project router (History API); never reload the page.
- Build DOM with createElement and textContent. No innerHTML with data.
- State goes through the store (subscribe in the view, unsubscribe in cleanup).
- HTTP only through the typed API client; handle loading, empty and error states.
- Spanish text from i18n/es.ts. Labelled inputs, keyboard accessible.
- Test behaviour with Testing Library.
