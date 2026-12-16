import { IconName } from '@shared/enums/icon-name.enum';
import { type IconShape } from '@shared/interfaces/i-icon-shape';

const path = (d: string): IconShape => ({ kind: 'path', d });

/** The design's icons, copied from its inline SVGs (Room.dc.html, Main.dc.html). */
export const ICON_REGISTRY: Readonly<Record<IconName, readonly IconShape[]>> = {
  [IconName.Alert]: [{ kind: 'circle', cx: 12, cy: 12, r: 9 }, path('M12 8v5M12 16h.01')],
  [IconName.ArrowRight]: [path('M5 12h14M13 5l7 7-7 7')],
  [IconName.Cards]: [
    { kind: 'rect', x: 3, y: 4, width: 8, height: 12, rx: 2 },
    { kind: 'rect', x: 13, y: 8, width: 8, height: 12, rx: 2 },
  ],
  [IconName.Check]: [path('M20 6 9 17l-5-5')],
  [IconName.ChevronDown]: [path('m6 9 6 6 6-6')],
  [IconName.ChevronLeft]: [path('m15 6-6 6 6 6')],
  [IconName.ChevronRight]: [path('m9 6 6 6-6 6')],
  [IconName.Clock]: [{ kind: 'circle', cx: 12, cy: 12, r: 9 }, path('M12 7v5l3 2')],
  [IconName.Close]: [path('M18 6 6 18M6 6l12 12')],
  [IconName.Coffee]: [
    path('M17 8h1a4 4 0 0 1 0 8h-1'),
    path('M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8z'),
    path('M6 2v2M10 2v2M14 2v2'),
  ],
  [IconName.Copy]: [
    { kind: 'rect', x: 9, y: 9, width: 12, height: 12, rx: 2 },
    path('M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'),
  ],
  [IconName.Crown]: [path('m2 7 5 5 5-8 5 8 5-5-2 12H4L2 7z')],
  [IconName.Download]: [path('M12 3v12M7 10l5 5 5-5M5 21h14')],
  [IconName.Edit]: [path('M12 20h9'), path('M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z')],
  [IconName.Eye]: [
    path('M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z'),
    { kind: 'circle', cx: 12, cy: 12, r: 3 },
  ],
  [IconName.Help]: [
    { kind: 'circle', cx: 12, cy: 12, r: 9 },
    path('M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3'),
    path('M12 17h.01'),
  ],
  [IconName.Link]: [
    path('M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5'),
    path('M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5'),
  ],
  [IconName.Minus]: [path('M5 12h14')],
  [IconName.Monitor]: [
    { kind: 'rect', x: 2, y: 3, width: 20, height: 14, rx: 2 },
    path('M8 21h8M12 17v4'),
  ],
  [IconName.Moon]: [path('M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z')],
  [IconName.Plus]: [path('M12 5v14M5 12h14')],
  [IconName.Refresh]: [path('M3 12a9 9 0 1 0 3-6.7L3 8'), path('M3 3v5h5')],
  [IconName.More]: [
    { kind: 'circle', cx: 12, cy: 5, r: 1 },
    { kind: 'circle', cx: 12, cy: 12, r: 1 },
    { kind: 'circle', cx: 12, cy: 19, r: 1 },
  ],
  [IconName.MoreHorizontal]: [
    { kind: 'circle', cx: 5, cy: 12, r: 1 },
    { kind: 'circle', cx: 12, cy: 12, r: 1 },
    { kind: 'circle', cx: 19, cy: 12, r: 1 },
  ],
  [IconName.Play]: [path('M7 4.5v15l12-7.5z')],
  [IconName.Settings]: [
    { kind: 'circle', cx: 12, cy: 12, r: 3 },
    path(
      'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    ),
  ],
  [IconName.Skip]: [path('m5 4 10 8-10 8V4z'), path('M19 5v14')],
  [IconName.Sparkle]: [path('M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z')],
  [IconName.Stop]: [{ kind: 'rect', x: 6, y: 6, width: 12, height: 12, rx: 2 }],
  [IconName.Sun]: [
    { kind: 'circle', cx: 12, cy: 12, r: 4 },
    path('M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2'),
    path('M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41'),
  ],
  [IconName.Trash]: [
    path('M3 6h18'),
    path('M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'),
    path('M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6'),
    path('M10 11v6M14 11v6'),
  ],
  [IconName.Users]: [
    path('M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2'),
    { kind: 'circle', cx: 9, cy: 7, r: 4 },
    path('M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75'),
  ],
};
