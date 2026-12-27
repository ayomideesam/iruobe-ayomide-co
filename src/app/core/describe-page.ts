import { DOCUMENT, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

const SITE_URL = 'https://ayomideesam.github.io/iruobe-ayomide-co/';

export interface PageDescription {
  readonly title: string;
  readonly description?: string;
  /** Path below the site root; '' is the home page. Leave out for pages that must not be indexed. */
  readonly canonicalPath?: string;
  readonly robots?: string;
  /** Text for link previews. */
  readonly share?: { readonly title: string; readonly description: string };
}

/** Writes the page's own <head> entries. Call it from the page component's constructor. */
export function describePage(page: PageDescription): void {
  const meta = inject(Meta);
  const document = inject(DOCUMENT);

  inject(Title).setTitle(page.title);
  if (page.description) meta.updateTag({ name: 'description', content: page.description });
  if (page.robots) meta.updateTag({ name: 'robots', content: page.robots });

  if (page.canonicalPath !== undefined) {
    const url = SITE_URL + page.canonicalPath;
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', url);

    if (page.share) {
      meta.updateTag({ property: 'og:title', content: page.share.title });
      meta.updateTag({ property: 'og:description', content: page.share.description });
      meta.updateTag({ property: 'og:type', content: 'website' });
      meta.updateTag({ property: 'og:url', content: url });
    }
  }
}
