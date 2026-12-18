import { buildJiraIssue } from './jira-issue.js';

describe('buildJiraIssue: Jira issue gövdesi', () => {
  const base = { projectKey: 'ATL', issueType: 'Task', description: null, context: null };

  it('açıklamayı ve pin bağlamını ayrı paragraflar yapar', () => {
    const issue = buildJiraIssue({ ...base, title: 'Kart aralıkları', description: 'Birinci.\n\nİkinci.', context: 'Pin #3 · https://site.com/' });
    expect(issue.fields.project.key).toBe('ATL');
    expect(issue.fields.labels).toEqual(['pin-feedback']);
    expect(issue.fields.description.content.map((node) => node.content[0]!.text)).toEqual([
      'Birinci.',
      'İkinci.',
      'Pin #3 · https://site.com/',
    ]);
  });

  it('başlığı tek satıra indirir ve Jira sınırında keser', () => {
    const issue = buildJiraIssue({ ...base, title: `Satır\nbir  ${'x'.repeat(300)}` });
    expect(issue.fields.summary).not.toContain('\n');
    expect(issue.fields.summary.length).toBeLessThanOrEqual(250);
  });

  it('açıklama boşsa yine geçerli bir belge gönderir', () => {
    const issue = buildJiraIssue({ ...base, title: 'Başlık' });
    expect(issue.fields.description.content).toHaveLength(1);
  });
});
