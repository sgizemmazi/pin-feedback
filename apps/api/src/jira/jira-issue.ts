/**
 * Jira'ya gönderilecek issue gövdesini hazırlar.
 * Jira Cloud açıklama alanında düz yazı değil "Atlassian Document Format" (ADF) ister.
 */
export type JiraIssueInput = {
  projectKey: string;
  issueType: string;
  title: string;
  description: string | null;
  /** Task bir balondan geldiyse: "Pin #12 · https://site.com/sayfa" gibi bir bağlam satırı. */
  context: string | null;
};

const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

export const buildJiraIssue = (input: JiraIssueInput) => {
  const paragraphs = [input.description, input.context]
    .filter((text): text is string => Boolean(text?.trim()))
    .flatMap((text) => text.split(/\n{2,}/))
    .map((text) => paragraph(text.trim()))
    .filter((node) => node.content[0].text);

  return {
    fields: {
      project: { key: input.projectKey },
      issuetype: { name: input.issueType },
      // Jira başlığı en fazla 255 karakter ve tek satır kabul eder.
      summary: input.title.replace(/\s+/g, ' ').trim().slice(0, 250),
      description: { type: 'doc', version: 1, content: paragraphs.length ? paragraphs : [paragraph('Pin Feedback üzerinden açıldı.')] },
      labels: ['pin-feedback'],
    },
  };
};
