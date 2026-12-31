// Global Search Index across apps, virtual files, notes, and calendar events
import { APP_REGISTRY } from './appRegistry.js';

export function buildSearchResults(query, { files = [], notes = [], events = [] } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const groups = [];

  const apps = APP_REGISTRY.filter((app) => {
    if (!q) return true;
    return (
      app.title.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.category.toLowerCase().includes(q) ||
      app.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }).slice(0, q ? 8 : 6);

  if (apps.length) {
    groups.push({
      group: 'Applications',
      items: apps.map((a) => ({
        type: 'app',
        id: a.id,
        title: a.title,
        subtitle: a.description,
        icon: a.icon,
        tint: a.tint
      }))
    });
  }

  if (q) {
    const matchedFiles = files
      .filter((f) => !f.trashed && (f.name.toLowerCase().includes(q) || (f.content || '').toLowerCase().includes(q)))
      .slice(0, 6);
    if (matchedFiles.length) {
      groups.push({
        group: 'Virtual Files',
        items: matchedFiles.map((f) => ({
          type: 'file',
          id: f.id,
          parentId: f.parentId,
          kind: f.type,
          title: f.name,
          subtitle: f.type === 'folder' ? 'Virtual folder' : 'Text file',
          icon: f.type === 'folder' ? 'folder' : 'file-text',
          tint: '#38bdf8'
        }))
      });
    }

    const matchedNotes = notes
      .filter((n) => n.title.toLowerCase().includes(q) || (n.content || '').toLowerCase().includes(q))
      .slice(0, 6);
    if (matchedNotes.length) {
      groups.push({
        group: 'Notes',
        items: matchedNotes.map((n) => ({
          type: 'note',
          id: n.id,
          title: n.title || 'Untitled Note',
          subtitle: (n.content || '').slice(0, 68) || 'Empty note',
          icon: 'notebook',
          tint: '#a78bfa'
        }))
      });
    }

    const matchedEvents = events
      .filter((ev) => ev.title.toLowerCase().includes(q) || (ev.description || '').toLowerCase().includes(q) || (ev.date || '').includes(q))
      .slice(0, 6);
    if (matchedEvents.length) {
      groups.push({
        group: 'Calendar Events',
        items: matchedEvents.map((ev) => ({
          type: 'event',
          id: ev.id,
          date: ev.date,
          title: ev.title,
          subtitle: `${ev.date}${ev.time ? ` · ${ev.time}` : ''}`,
          icon: 'calendar',
          tint: '#60a5fa'
        }))
      });
    }
  }

  return groups;
}
