import { useEffect } from 'react';

import { APP_NAME } from '../lib/appName';

// The browser tab says which page this is: "Orders · WMS". Leave the
// title empty while the page is still loading what it is named after.
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
    return () => {
      document.title = APP_NAME;
    };
  }, [title]);
}
