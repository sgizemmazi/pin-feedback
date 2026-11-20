const toggleButton = document.querySelector<HTMLButtonElement>('#toggle')!;
const statusText = document.querySelector<HTMLParagraphElement>('#status')!;
const errorText = document.querySelector<HTMLDivElement>('#error')!;

type OverlayState = { active: boolean };

const render = ({ active }: OverlayState): void => {
  toggleButton.dataset.active = String(active);
  toggleButton.textContent = active ? 'Yorum modunu kapat' : 'Yorum modunu aç';
  statusText.textContent = active ? 'Sayfada bir elemente tıkla.' : 'Yorum modu kapalı.';
};

const getActiveTabId = async (): Promise<number | undefined> => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
};

/** Script henüz enjekte edilmediyse mesaj hata verir; bu da "kapalı" demektir. */
const readState = async (tabId: number): Promise<OverlayState> => {
  try {
    return await chrome.tabs.sendMessage<{ type: string }, OverlayState>(tabId, { type: 'pf:status' });
  } catch {
    return { active: false };
  }
};

const toggle = async (): Promise<void> => {
  errorText.textContent = '';
  const tabId = await getActiveTabId();
  if (tabId === undefined) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    const state = await chrome.tabs.sendMessage<{ type: string }, OverlayState>(tabId, { type: 'pf:toggle' });
    render(state);
    if (state.active) window.close();
  } catch {
    errorText.textContent = 'Bu sayfada çalışamıyor (chrome:// sayfaları ve Web Store kapalıdır).';
  }
};

toggleButton.addEventListener('click', toggle);
getActiveTabId().then((tabId) => (tabId === undefined ? undefined : readState(tabId).then(render)));
