import { useEffect } from 'react';

const APP_NAME = 'Inventory Management';

// The browser tab says which page this is: "Orders · Inventory Management". Leave the
// title empty while the page is still loading what it is named after.
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
    return () => {
      document.title = APP_NAME;
    };
  }, [title]);
}
