import { Component } from '@angular/core';

@Component({
  selector: 'app-no-project',
  template: `
    <section class="empty">
      <h2>Bir proje seç</h2>
      <p>Soldaki listeden bir proje seçince müşteri yorumları burada görünür.</p>
    </section>
  `,
  styles: `
    :host { flex: 1; display: flex; }
    .empty {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding: 48px;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      text-align: center;
    }
    h2 { margin: 0; font-size: 16px; }
    p { margin: 0; color: var(--text-muted); }
  `,
})
export class NoProject {}
