import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { DomSanitizer, Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { PlButton, PlCodeBlock, PlEmptyState, PlPage } from '@plyra/ui';
import { GUIDES } from '../generated/guides';

@Component({
  selector: 'docs-not-found',
  imports: [PlPage, PlEmptyState, PlButton, RouterLink],
  template: `<pl-page heading="Page not found"
    ><pl-empty-state
      heading="Nothing at this address"
      message="The page may have moved. Search with Ctrl+K, or start from the component list."
      ><a plButton routerLink="/components">All components</a></pl-empty-state
    ></pl-page
  >`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFound {}

@Component({
  selector: 'docs-guide',
  imports: [PlPage, PlCodeBlock, NotFound],
  template: `@if (guide(); as g) {
      <pl-page [heading]="g.title" width="wide"
        ><div class="docs-guide" (click)="follow($event)">
          @for (b of g.blocks; track $index) {
            @if (b.code !== undefined) {
              <pl-code-block [code]="b.code" [language]="$any(b.lang)" />
            } @else {
              <div class="pl-prose" [innerHTML]="b.html"></div>
            }
          }</div
      ></pl-page>
    } @else {
      <docs-not-found />
    }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuidePage {
  readonly name = input.required<string>();
  private readonly sanitizer = inject(DomSanitizer);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  /** Where the site is served from: `/`, or a folder such as `/plyra-ui/` on GitHub Pages. */
  private readonly base = this.location.prepareExternalUrl('/');
  // The HTML is built from this repository's own Markdown, never from user input.
  protected readonly guide = computed(() => {
    const g = GUIDES[this.name()];
    return (
      g && {
        title: g.title,
        blocks: g.blocks.map((b) => ({
          ...b,
          html:
            b.html &&
            this.sanitizer.bypassSecurityTrustHtml(
              b.html.replaceAll('href="/', `href="${this.base}`),
            ),
        })),
      }
    );
  });
  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(`${this.guide()?.title ?? 'Page not found'} · Plyra`));
  }
  protected follow(event: MouseEvent): void {
    const href = (event.target as Element).closest('a')?.getAttribute('href');
    if (!href?.startsWith(this.base) || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    void this.router.navigateByUrl(this.location.normalize(href));
  }
}
