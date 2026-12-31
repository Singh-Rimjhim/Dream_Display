import { z } from 'zod';
import { VFS_ROOT_ID } from './defaults.js';

export const registerSchema = z.object({
  email: z.string().trim().email('Valid email address is required').max(180).transform((v) => v.toLowerCase()),
  displayName: z.string().trim().min(1, 'Display name is required').max(64),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128)
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required').max(180).transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Password is required').max(128)
});

const safeId = z.string().trim().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/, 'Invalid identifier');

const positionSchema = z.object({
  x: z.number().finite().min(-2000).max(10000),
  y: z.number().finite().min(-2000).max(10000)
});

const widgetStateSchema = z.object({
  visible: z.boolean(),
  x: z.number().finite().min(-2000).max(10000).nullable(),
  y: z.number().finite().min(-2000).max(10000).nullable()
});

export const prefsSchema = z.object({
  theme: z.enum(['dark', 'light']).optional(),
  accent: z.string().trim().min(1).max(40).optional(),
  customAccent: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
  iconStyle: z.enum(['glass', 'neon', 'solid', 'minimal']).optional(),
  iconSize: z.number().finite().min(48).max(120).optional(),
  gridSnap: z.boolean().optional(),
  dockPosition: z.enum(['bottom', 'top', 'left']).optional(),
  windowStyle: z.enum(['glass', 'ultra-glass', 'crisp', 'solid']).optional(),
  glassOpacity: z.number().finite().min(0.35).max(1).optional(),
  animations: z.boolean().optional(),
  reducedMotion: z.boolean().optional(),
  animationIntensity: z.number().finite().min(0.1).max(3).optional(),
  showWidgets: z.boolean().optional(),
  startupApps: z.array(z.string().trim().max(64)).max(32).optional(),
  wallpaper: z.object({
    type: z.enum(['preset', 'custom-gradient', 'image']).optional(),
    presetId: z.string().trim().max(64).optional(),
    customGradient: z.string().max(500).nullable().optional(),
    imageId: z.string().max(120).nullable().optional(),
    imageSrc: z.null().optional(),
    fit: z.enum(['cover', 'contain', '100% 100%', 'auto']).optional(),
    position: z.enum(['center', 'top', 'bottom', 'left', 'right']).optional(),
    mode: z.enum(['none', 'particles', 'starfield', 'geometric']).optional()
  }).optional(),
  favoriteWallpapers: z.array(z.string().trim().max(64)).max(50).optional(),
  desktopIconPositions: z.record(safeId, positionSchema).optional(),
  widgetStates: z.record(safeId, widgetStateSchema).optional(),
  weatherConfig: z.object({
    provider: z.literal('open-meteo').optional(),
    city: z.string().trim().max(100).optional(),
    latitude: z.union([z.string().max(32), z.number()]).optional(),
    longitude: z.union([z.string().max(32), z.number()]).optional(),
    unit: z.enum(['C', 'F']).optional()
  }).optional(),
  pinnedApps: z.array(z.string().trim().max(64)).max(32).optional()
});

export const vfsNodeSchema = z.object({
  id: safeId,
  parentId: safeId.nullable(),
  name: z.string().trim().min(1).max(180),
  type: z.enum(['folder', 'file']),
  content: z.string().max(500000).optional(),
  createdAt: z.number().finite().optional(),
  updatedAt: z.number().finite().optional(),
  trashed: z.boolean().optional(),
  trashedAt: z.number().finite().optional(),
  originalParentId: safeId.nullable().optional()
});

export const vfsNodesArraySchema = z.array(vfsNodeSchema).max(2000).refine(
  (nodes) => nodes.some((n) => n.id === VFS_ROOT_ID && n.type === 'folder'),
  { message: 'VFS must include the root folder' }
);

export const noteCreateSchema = z.object({
  id: safeId.optional(),
  title: z.string().max(240).default('Untitled Note'),
  content: z.string().max(200000).default(''),
  pinned: z.boolean().optional().default(false),
  createdAt: z.number().finite().optional(),
  updatedAt: z.number().finite().optional()
});

export const noteUpdateSchema = z.object({
  title: z.string().max(240).optional(),
  content: z.string().max(200000).optional(),
  pinned: z.boolean().optional(),
  updatedAt: z.number().finite().optional()
});

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

export const eventCreateSchema = z.object({
  id: safeId.optional(),
  title: z.string().trim().min(1, 'Event title is required').max(180),
  date: z.string().regex(dateKeyRegex, 'Date must be YYYY-MM-DD'),
  time: z.string().max(16).optional().default(''),
  description: z.string().max(2000).optional().default('')
});

export const eventUpdateSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  date: z.string().regex(dateKeyRegex).optional(),
  time: z.string().max(16).optional(),
  description: z.string().max(2000).optional()
});

export const checklistSchema = z.object({
  items: z.array(z.object({
    id: safeId,
    text: z.string().trim().min(1).max(300),
    done: z.boolean()
  })).max(500)
});

export const quickNoteSchema = z.object({
  content: z.string().max(100000)
});

export const focusSchema = z.object({
  focusMinutes: z.number().finite().min(1).max(120).optional(),
  breakMinutes: z.number().finite().min(1).max(60).optional(),
  longBreakMinutes: z.number().finite().min(1).max(90).optional(),
  task: z.string().max(200).optional(),
  ambientEnabled: z.boolean().optional(),
  sessionsCompleted: z.number().int().min(0).max(100000).optional(),
  history: z.array(z.object({
    id: safeId,
    task: z.string().max(200),
    minutes: z.number().finite().min(1).max(240),
    completedAt: z.number().finite()
  })).max(200).optional()
});

export const migrateLocalSchema = z.object({
  overwrite: z.boolean().optional().default(false),
  prefs: prefsSchema.nullable().optional(),
  vfs: vfsNodesArraySchema.nullable().optional(),
  notes: z.array(noteCreateSchema.extend({ id: safeId })).max(1000).nullable().optional(),
  events: z.array(eventCreateSchema.extend({ id: safeId })).max(1000).nullable().optional(),
  checklist: z.array(z.object({
    id: safeId,
    text: z.string().trim().min(1).max(300),
    done: z.boolean()
  })).max(500).nullable().optional(),
  quickNote: z.string().max(100000).nullable().optional(),
  focus: focusSchema.nullable().optional()
});

export function parseBody(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    const first = result.error.issues?.[0];
    const message = first
      ? `${first.path.length ? `${first.path.join('.')}: ` : ''}${first.message}`
      : 'Invalid request payload';
    return { ok: false, error: message, issues: result.error.issues || [] };
  }
  return { ok: true, data: result.data };
}

export function isValidSafeId(id) {
  return safeId.safeParse(id).success;
}
