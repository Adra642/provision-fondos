import { adminLinks } from '../../components/admin-links';
import { pageTitle } from '../../components/page';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import type { View } from '../../router/router';

/** Entry page of the administration area. */
export const adminIndexView: View = (container) => {
  container.append(
    el('main', { class: 'mx-auto max-w-5xl space-y-4 p-6' }, [
      pageTitle(es.admin.title, 'settings'),
      adminLinks(),
    ]),
  );
  return undefined;
};
