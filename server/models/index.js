import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    displayName: { type: String, required: true, trim: true, maxlength: 64 },
    passwordHash: { type: String, required: true },
    passwordSalt: { type: String, required: true }
  },
  { timestamps: true }
);

const sessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } }
  },
  { timestamps: true }
);

const userPreferencesSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    prefs: { type: mongoose.Schema.Types.Mixed, required: true }
  },
  { timestamps: true }
);

const vfsNodeStoreSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    nodes: { type: [mongoose.Schema.Types.Mixed], required: true, default: [] }
  },
  { timestamps: true }
);

const noteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    noteId: { type: String, required: true },
    title: { type: String, default: 'Untitled Note', maxlength: 240 },
    content: { type: String, default: '', maxlength: 200000 },
    pinned: { type: Boolean, default: false },
    createdAtMs: { type: Number, required: true },
    updatedAtMs: { type: Number, required: true }
  },
  { timestamps: true }
);
noteSchema.index({ userId: 1, noteId: 1 }, { unique: true });

const calendarEventSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    eventId: { type: String, required: true },
    title: { type: String, required: true, maxlength: 180 },
    date: { type: String, required: true, index: true },
    time: { type: String, default: '', maxlength: 16 },
    description: { type: String, default: '', maxlength: 2000 }
  },
  { timestamps: true }
);
calendarEventSchema.index({ userId: 1, eventId: 1 }, { unique: true });

const checklistStateSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: {
      type: [
        {
          _id: false,
          id: { type: String, required: true },
          text: { type: String, required: true, maxlength: 300 },
          done: { type: Boolean, default: false }
        }
      ],
      default: []
    }
  },
  { timestamps: true }
);

const quickNoteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    content: { type: String, default: '', maxlength: 100000 }
  },
  { timestamps: true }
);

const focusStateSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    focusMinutes: { type: Number, default: 25 },
    breakMinutes: { type: Number, default: 5 },
    longBreakMinutes: { type: Number, default: 15 },
    task: { type: String, default: '', maxlength: 200 },
    ambientEnabled: { type: Boolean, default: false },
    sessionsCompleted: { type: Number, default: 0 },
    history: {
      type: [
        {
          _id: false,
          id: { type: String, required: true },
          task: { type: String, required: true, maxlength: 200 },
          minutes: { type: Number, required: true },
          completedAt: { type: Number, required: true }
        }
      ],
      default: []
    }
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Session = mongoose.models.Session || mongoose.model('Session', sessionSchema);
export const UserPreferences = mongoose.models.UserPreferences || mongoose.model('UserPreferences', userPreferencesSchema);
export const VfsStore = mongoose.models.VfsStore || mongoose.model('VfsStore', vfsNodeStoreSchema);
export const Note = mongoose.models.Note || mongoose.model('Note', noteSchema);
export const CalendarEvent = mongoose.models.CalendarEvent || mongoose.model('CalendarEvent', calendarEventSchema);
export const ChecklistState = mongoose.models.ChecklistState || mongoose.model('ChecklistState', checklistStateSchema);
export const QuickNote = mongoose.models.QuickNote || mongoose.model('QuickNote', quickNoteSchema);
export const FocusState = mongoose.models.FocusState || mongoose.model('FocusState', focusStateSchema);
