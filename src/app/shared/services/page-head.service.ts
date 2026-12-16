import { DOCUMENT } from '@angular/common';
import { Service, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import {
  type ActivatedRouteSnapshot,
  type RouterStateSnapshot,
  TitleStrategy,
} from '@angular/router';
import { APP_ORIGIN } from '@core/tokens/app-origin.token';
import { type IPageData } from '@shared/interfaces/i-page-data';

/** The robots tag, its value on a page search engines should leave out, and the canonical link. */
const ROBOTS = 'robots';
const NO_INDEX = 'noindex';
const CANONICAL = 'canonical';
const CANONICAL_SELECTOR = `link[rel="${CANONICAL}"]`;
/** Where a URL's path ends: the query or the fragment are not part of the canonical address. */
const PATH_END = /[?#]/;

/**
 * Keeps the document head in step with the page on each navigation: the route's title (as
 * Angular's default strategy does), a canonical link on the pages search engines may list, and
 * `noindex` on the rest. The router calls it, so nothing has to subscribe to navigation.
 */
@Service()
export class PageHeadService extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly origin = inject(APP_ORIGIN);

  /** Applies the page's title, canonical link and robots tag. */
  public override updateTitle(snapshot: RouterStateSnapshot): void {
    const title = this.buildTitle(snapshot);
    if (title !== undefined) {
      this.title.setTitle(title);
    }
    if (isIndexed(snapshot.root)) {
      this.meta.removeTag(`name='${ROBOTS}'`);
      this.canonicalLink().href = this.origin + (snapshot.url.split(PATH_END).at(0) ?? '');
    } else {
      this.meta.updateTag({ name: ROBOTS, content: NO_INDEX });
      this.document.head.querySelector(CANONICAL_SELECTOR)?.remove();
    }
  }

  /** The page's canonical link, added to the head the first time it's needed. */
  private canonicalLink(): HTMLLinkElement {
    const found = this.document.head.querySelector<HTMLLinkElement>(CANONICAL_SELECTOR);
    if (found !== null) {
      return found;
    }
    const link = this.document.createElement('link');
    link.rel = CANONICAL;
    this.document.head.append(link);
    return link;
  }
}

/** @returns Whether the page shown, the deepest route, may be listed by search engines. */
function isIndexed(root: ActivatedRouteSnapshot): boolean {
  let route = root;
  while (route.firstChild !== null) {
    route = route.firstChild;
  }
  return (route.data as IPageData).indexed === true;
}
