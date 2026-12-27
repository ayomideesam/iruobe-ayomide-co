import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';

/** Sticky header with the phone menu. */
@Component({
  selector: 'header[appSiteHeader]',
  exportAs: 'siteHeader',
  templateUrl: './site-header.html',
  host: {
    '[class.is-open]': 'open()',
    '[class.is-scrolled]': 'scrolled()',
    '(document:keydown.escape)': 'closeWithEscape()',
    '(document:click)': 'closeFromOutside($event)',
  },
})
export class SiteHeader {
  readonly open = signal(false);
  protected readonly scrolled = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly menuButton = viewChild.required<ElementRef<HTMLButtonElement>>('menuButton');

  constructor() {
    const listeners = new AbortController();
    inject(DestroyRef).onDestroy(() => listeners.abort());

    afterNextRender(() => {
      const { signal } = listeners;
      const onScroll = () => this.scrolled.set(window.scrollY > 8);
      window.addEventListener('scroll', onScroll, { passive: true, signal });
      onScroll();

      // The menu is laid out in the header from this width up.
      window.matchMedia('(min-width: 1040px)').addEventListener(
        'change',
        (query) => { if (query.matches) this.open.set(false); },
        { signal },
      );
    });
  }

  protected closeOnLink(event: Event): void {
    if (event.target instanceof Element && event.target.closest('a')) this.open.set(false);
  }

  protected closeWithEscape(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.menuButton().nativeElement.focus();
  }

  protected closeFromOutside(event: Event): void {
    if (event.target instanceof Node && !this.host.nativeElement.contains(event.target)) this.open.set(false);
  }
}
