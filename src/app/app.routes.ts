import { type Routes } from '@angular/router';
import {
  JOIN_ROUTE_SEGMENT,
  MY_ROOMS_ROUTE_SEGMENT,
  PRIVACY_ROUTE_SEGMENT,
  ROOM_ID_PARAM,
  ROOM_ROUTE_SEGMENT,
  TERMS_ROUTE_SEGMENT,
} from '@shared/constants/routes.constants';
import { returningGuestGuard } from '@shared/guards/returning-guest.guard';
import { type IPageData } from '@shared/interfaces/i-page-data';
import { roomMemberGuard } from '@shared/guards/room-member.guard';

/** The pages search engines may list; every other page is `noindex` (PageHeadService). */
const INDEXED: IPageData = { indexed: true };

/**
 * Root route table. Every page is lazy-loaded from a default export (CLAUDE.md §6). A room's link
 * shows the room to its participants and the join form to everyone else (`roomMemberGuard`); a
 * returning guest arriving at the home page lands on My rooms (`returningGuestGuard`); any other
 * address shows "Page not found".
 */
export const routes: Routes = [
  {
    path: '',
    title: 'PlanningPoker — Estimate together',
    data: INDEXED,
    canActivate: [returningGuestGuard],
    loadComponent: () => import('@features/landing/landing-page.component'),
  },
  {
    path: MY_ROOMS_ROUTE_SEGMENT,
    title: 'PlanningPoker — My rooms',
    loadComponent: () => import('@features/my-rooms/my-rooms-page.component'),
  },
  {
    path: `${ROOM_ROUTE_SEGMENT}/:${ROOM_ID_PARAM}/${JOIN_ROUTE_SEGMENT}`,
    title: 'PlanningPoker — Join the room',
    loadComponent: () => import('@features/join/join-page.component'),
  },
  {
    path: `${ROOM_ROUTE_SEGMENT}/:${ROOM_ID_PARAM}`,
    title: 'PlanningPoker — Planning room',
    canActivate: [roomMemberGuard],
    loadComponent: () => import('@features/room/room-page.component'),
  },
  {
    path: TERMS_ROUTE_SEGMENT,
    title: 'PlanningPoker — Terms of use',
    data: INDEXED,
    loadComponent: () => import('@features/legal/terms-page.component'),
  },
  {
    path: PRIVACY_ROUTE_SEGMENT,
    title: 'PlanningPoker — Privacy policy',
    data: INDEXED,
    loadComponent: () => import('@features/legal/privacy-page.component'),
  },
  {
    // An unknown address says so, rather than showing the home page under a wrong link. The
    // server sends the same page with a 404 status (staticwebapp.config.json, responseOverrides).
    path: '**',
    title: 'PlanningPoker — Page not found',
    loadComponent: () => import('@features/not-found/not-found-page.component'),
  },
];
