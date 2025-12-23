'use client';

import { useEffect } from 'react';

export function HydrationFix() {
  useEffect(() => {
    // This effect runs only on the client after hydration
    const body = document.body;
    if (body) {
      // Remove the data-no-hydrate attribute after hydration
      body.removeAttribute('data-no-hydrate');
      
      // Clean up any extension-added attributes that might cause hydration issues
      const attributes = body.getAttributeNames();
      attributes.forEach(attr => {
        if (attr.startsWith('__processed_') || attr.startsWith('bis_')) {
          body.removeAttribute(attr);
        }
      });
    }
  }, []);

  return null;
}
