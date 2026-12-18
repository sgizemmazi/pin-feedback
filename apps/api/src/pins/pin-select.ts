/** Mesaj olarak dışarı gönderilen alanlar. */
export const MESSAGE_SELECT = {
  id: true,
  body: true,
  authorType: true,
  createdAt: true,
  author: { select: { name: true, role: true } },
} as const;

/** Eklentiye ve dashboard'a giden balon bilgisi. Gizli alan içermez. */
export const PIN_SELECT = {
  id: true,
  number: true,
  pageUrl: true,
  selector: true,
  textSnippet: true,
  positionX: true,
  positionY: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  createdBy: { select: { name: true } },
  messages: { orderBy: { createdAt: 'asc' }, select: MESSAGE_SELECT },
  proposals: {
    orderBy: { createdAt: 'asc' },
    select: { id: true, cssChanges: true, targetSelector: true, textChange: true, decision: true, createdAt: true },
  },
  pullRequests: {
    orderBy: { createdAt: 'asc' },
    select: { id: true, number: true, url: true, status: true },
  },
  tasks: {
    orderBy: { createdAt: 'asc' },
    select: { id: true, title: true, status: true, jiraKey: true, createdAt: true, assignee: { select: { name: true } } },
  },
} as const;
