import { setupWorker } from 'msw/browser';

import { handlers } from './handlers';

const CONTROL_TIMEOUT_MS = 2500;

const waitForControl = async (): Promise<void> => {
  if (navigator.serviceWorker.controller) return;
  await Promise.race([
    new Promise<void>((resolve) => {
      navigator.serviceWorker.addEventListener(
        'controllerchange',
        () => resolve(),
        { once: true },
      );
    }),
    new Promise<void>((resolve) => setTimeout(resolve, CONTROL_TIMEOUT_MS)),
  ]);
};

export const startDemo = async (): Promise<void> => {
  await setupWorker(...handlers).start({
    onUnhandledFrame: 'bypass',
    quiet: true,
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  });
  await waitForControl();
};
