import {
  ArrowRight,
  Ban,
  Banknote,
  Building2,
  ChartColumn,
  Check,
  CircleAlert,
  CircleCheck,
  Clock,
  createElement,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  House,
  type IconNode,
  Inbox,
  Info,
  LoaderCircle,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Paperclip,
  Pencil,
  Plus,
  Receipt,
  RotateCw,
  Save,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sun,
  Tags,
  Trash2,
  Undo2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide';

/** The icons the app uses; importing them one by one keeps the rest out of the bundle. */
const ICONS = {
  add: Plus,
  arrow: ArrowRight,
  attach: Paperclip,
  ban: Ban,
  check: Check,
  error: CircleAlert,
  success: CircleCheck,
  info: Info,
  loading: LoaderCircle,
  eye: Eye,
  eyeOff: EyeOff,
  external: ExternalLink,
  home: House,
  inbox: Inbox,
  login: LogIn,
  logout: LogOut,
  comment: MessageSquare,
  edit: Pencil,
  money: Banknote,
  retry: RotateCw,
  save: Save,
  search: Search,
  send: Send,
  shield: ShieldCheck,
  trash: Trash2,
  undo: Undo2,
  upload: Upload,
  userCheck: UserCheck,
  userPlus: UserPlus,
  wallet: Wallet,
  close: X,
  moon: Moon,
  sun: Sun,
  clock: Clock,
  chart: ChartColumn,
  department: Building2,
  menu: Menu,
  request: FileText,
  settlement: Receipt,
  settings: Settings,
  tags: Tags,
  users: Users,
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;

/**
 * A decorative icon, hidden from assistive technology: the text beside it carries the
 * meaning, so no control ever relies on an icon alone.
 */
export function icon(name: IconName, className = 'size-4 shrink-0'): SVGElement {
  const svg = createElement(ICONS[name]);
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function logo(viewBox: string, paths: readonly (readonly [string, string])[]): SVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('class', 'size-5 shrink-0');
  svg.setAttribute('aria-hidden', 'true');
  for (const [d, fill] of paths) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', fill);
    svg.append(path);
  }
  return svg;
}

/** Google's "G" in its own colors, as its branding rules require. */
export const googleLogo = (): SVGElement =>
  logo('0 0 48 48', [
    [
      'M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84c-.51 2.75-2.06 5.08-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.17z',
      '#4285F4',
    ],
    [
      'M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7C7.96 41.07 15.4 46 24 46z',
      '#34A853',
    ],
    [
      'M11.69 28.18C11.25 26.86 11 25.45 11 24s.25-2.86.69-4.18v-5.7H4.34C2.85 17.09 2 20.45 2 24s.85 6.91 2.34 9.88l7.35-5.7z',
      '#FBBC05',
    ],
    [
      'M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 4.18 29.93 2 24 2 15.4 2 7.96 6.93 4.34 14.12l7.35 5.7c1.73-5.2 6.58-9.07 12.31-9.07z',
      '#EA4335',
    ],
  ]);

/** GitHub's mark, in the current text color so it works on both themes. */
export const githubLogo = (): SVGElement =>
  logo('0 0 16 16', [
    [
      'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z',
      'currentColor',
    ],
  ]);
