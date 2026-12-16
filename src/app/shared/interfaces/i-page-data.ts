/** What a route's `data` tells the page head (`PageHeadService`). */
export interface IPageData {
  /**
   * Search engines may list this page: it gets a canonical link. Any other page is marked
   * `noindex`: rooms are private, and an unknown address is not a page.
   */
  readonly indexed?: boolean;
}
