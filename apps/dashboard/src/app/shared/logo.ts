import { Component, input } from '@angular/core';

/** Pin Feedback işareti: üç dolu kare ve dikişli bir yama. */
@Component({
  selector: 'app-logo',
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="2" width="9" height="9" rx="1.5" [attr.fill]="color()" />
      <rect x="13" y="2" width="9" height="9" rx="1.5" [attr.fill]="color()" opacity="0.55" />
      <rect x="2" y="13" width="9" height="9" rx="1.5" [attr.fill]="color()" opacity="0.55" />
      <rect x="13.75" y="13.75" width="7.5" height="7.5" rx="1.25" fill="none" stroke="#B65A3C" stroke-width="1.5" stroke-dasharray="2 1.6" />
    </svg>
  `,
})
export class Logo {
  readonly size = input(24);
  readonly color = input('#4F725D');
}
