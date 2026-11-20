import { createOverlay } from './overlay';

declare global {
  interface Window {
    __pinFeedbackLoaded?: boolean;
  }
}

type OverlayMessage = { type: 'pf:toggle' | 'pf:status' };

/** Popup script'i her tıklamada yeniden enjekte edebilir; tek kez kurulmalı. */
if (!window.__pinFeedbackLoaded) {
  window.__pinFeedbackLoaded = true;
  const overlay = createOverlay();

  chrome.runtime.onMessage.addListener((message: OverlayMessage, _sender, sendResponse) => {
    if (message.type === 'pf:toggle') overlay.toggle();
    sendResponse({ active: overlay.isActive() });
  });
}
