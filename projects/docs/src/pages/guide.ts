import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { DomSanitizer, Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { KlButton, KlCodeBlock, KlEmptyState, KlPage } from '@keel/ui';
import { GUIDES } from '../generated/guides';

@Component({
  selector: 'docs-not-found',
  imports: [KlPage, KlEmptyState, KlButton, RouterLink],
  template: `<kl-page heading="Page not found"
    ><kl-empty-state
      heading="Nothing at this address"
      message="The page may have moved. Search with Ctrl+K, or start from the component list."
      ><a klButton routerLink="/components">All components</a></kl-empty-state
    ></kl-page
  >`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFound {}

@Component({
  selector: 'docs-guide',
  imports: [KlPage, KlCodeBlock, NotFound],
  template: `@if (guide(); as g) {
      <kl-page [heading]="g.title" width="wide"
        ><div class="docs-guide" (click)="follow($event)">
          @for (b of g.blocks; track $index) {
            @if (b.code !== undefined) {
              <kl-code-block [code]="b.code" [language]="$any(b.lang)" />
            } @else {
              <div class="kl-prose" [innerHTML]="b.html"></div>
            }
          }</div
      ></kl-page>
    } @else {
      <docs-not-found />
    }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuidePage {
  readonly name = input.required<string>();
  private readonly sanitizer = inject(DomSanitizer);
  private readonly router = inject(Router);
  // The HTML is built from this repository's own Markdown, never from user input.
  protected readonly guide = computed(() => {
    const g = GUIDES[this.name()];
    return (
      g && {
        title: g.title,
        blocks: g.blocks.map((b) => ({
          ...b,
          html: b.html && this.sanitizer.bypassSecurityTrustHtml(b.html),
        })),
      }
    );
  });
  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(`${this.guide()?.title ?? 'Page not found'} · Keel`));
  }
  protected follow(event: MouseEvent): void {
    const href = (event.target as Element).closest('a')?.getAttribute('href');
    if (!href?.startsWith('/') || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    void this.router.navigateByUrl(href);
  }
}
