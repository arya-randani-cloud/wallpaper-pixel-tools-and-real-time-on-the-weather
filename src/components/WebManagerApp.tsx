import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BookOpen,
  Check,
  CheckSquare,
  Cloud,
  ExternalLink,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Search,
  StickyNote as StickyNoteIcon,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { auth, db, logOut, signInWithGoogle } from '../firebase';
import { handleFirestoreError, OperationType } from '../firestoreErrors';
import {
  BLUEPRINT_LIMITS,
  clampNoteCoords,
  clampTodoOrder,
  formatJournalTimestamp,
  makeSafeDocId,
  sanitizeDisplayName,
  sanitizeJournalDateLabel,
  sanitizeJournalText,
  sanitizeNoteColor,
  sanitizeNoteText,
  sanitizeTodoText,
  sortTodosForDisplay,
  type CloudJournalEntry,
  type CloudStickyNote,
  type CloudTodo,
  type NoteColor,
} from '../utils/cloudSyncLogic';

const COLOR_STYLES: Record<
  NoteColor,
  { label: string; bg: string; border: string; swatch: string }
> = {
  gold: {
    label: 'Emas',
    bg: 'bg-[#2D2618]',
    border: 'border-[#C9A033]',
    swatch: 'bg-[#F2C94C]',
  },
  sage: {
    label: 'Hijau',
    bg: 'bg-[#1A2B24]',
    border: 'border-[#5CA978]',
    swatch: 'bg-[#8BD494]',
  },
  sky: {
    label: 'Biru',
    bg: 'bg-[#19263B]',
    border: 'border-[#5B9AD6]',
    swatch: 'bg-[#7AB8F5]',
  },
  rose: {
    label: 'Mawar',
    bg: 'bg-[#2E1D28]',
    border: 'border-[#C9768A]',
    swatch: 'bg-[#F296AC]',
  },
};

const POSITION_PRESETS = [
  { id: 'center', label: 'Tengah', x: 560, y: 120 },
  { id: 'left', label: 'Kiri Atas', x: 320, y: 90 },
  { id: 'right', label: 'Kanan Atas', x: 860, y: 90 },
  { id: 'bottom', label: 'Bawah', x: 560, y: 420 },
] as const;

interface LocalWallpaperBackup {
  userName?: string;
  todos?: Array<{ id?: string; text?: string; done?: boolean }>;
  journal?: Array<{ id?: string; text?: string; date?: string }>;
  notes?: Array<{ id?: string; text?: string; color?: string; x?: number; y?: number }>;
}

function readLocalWallpaperState(): LocalWallpaperBackup | null {
  try {
    const raw = localStorage.getItem('ruang_fokus_pixel_wallpaper_v1');
    if (!raw) return null;
    return JSON.parse(raw) as LocalWallpaperBackup;
  } catch {
    return null;
  }
}

function getTimestampMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function WebManagerApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [migratedLocal, setMigratedLocal] = useState(true);
  const [displayName, setDisplayName] = useState('Kawan');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('Kawan');

  const [todos, setTodos] = useState<CloudTodo[]>([]);
  const [journal, setJournal] = useState<CloudJournalEntry[]>([]);
  const [notes, setNotes] = useState<CloudStickyNote[]>([]);

  // Forms & local drafts
  const [todoDraft, setTodoDraft] = useState('');
  const [todoFilter, setTodoFilter] = useState<'all' | 'active' | 'done'>('all');
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [editingTodoText, setEditingTodoText] = useState('');

  const [journalDraft, setJournalDraft] = useState('');
  const [journalSearch, setJournalSearch] = useState('');
  const [editingJournalId, setEditingJournalId] = useState<string | null>(null);
  const [editingJournalText, setEditingJournalText] = useState('');

  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteColor, setNewNoteColor] = useState<NoteColor>('gold');
  const [newNotePreset, setNewNotePreset] = useState<(typeof POSITION_PRESETS)[number]['id']>('center');
  const [noteTextDrafts, setNoteTextDrafts] = useState<Record<string, string>>({});
  const noteDebounceTimers = useRef<Record<string, number>>({});

  const [authBusy, setAuthBusy] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setWorkspaceReady(false);
        setTodos([]);
        setJournal([]);
        setNotes([]);
      }
    });
    return unsub;
  }, []);

  // Ensure Master Gate workspace doc exists before attaching subcollection listeners
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;
    let cancelled = false;

    async function ensureWorkspace() {
      const wsPath = `users/${uid}`;
      const wsRef = doc(db, 'users', uid!);
      try {
        const snap = await getDoc(wsRef);
        if (!snap.exists()) {
          const fallbackName = sanitizeDisplayName(
            readLocalWallpaperState()?.userName || user?.displayName?.split(' ')[0] || 'Kawan',
          );
          await setDoc(wsRef, {
            ownerId: uid,
            displayName: fallbackName,
            migratedLocal: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        if (!cancelled) setWorkspaceReady(true);
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, wsPath);
        } catch (wrapped) {
          if (!cancelled) setFatalError(wrapped as Error);
        }
      }
    }

    void ensureWorkspace();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, user?.displayName]);

  // Real-time Firestore listeners (strictly gated on authReady && uid && workspaceReady)
  useEffect(() => {
    if (!authReady || !uid || !workspaceReady) return;

    const wsPath = `users/${uid}`;
    const todosPath = `users/${uid}/todos`;
    const journalPath = `users/${uid}/journal`;
    const notesPath = `users/${uid}/notes`;

    const unsubWs = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        const nextName = sanitizeDisplayName(String(data.displayName || 'Kawan'));
        setDisplayName(nextName);
        setNameDraft(nextName);
        setMigratedLocal(Boolean(data.migratedLocal));
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, wsPath);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      },
    );

    const todosQuery = query(
      collection(db, todosPath),
      where('ownerId', '==', uid),
      limit(50),
    );
    const unsubTodos = onSnapshot(
      todosQuery,
      (snap) => {
        const rows: CloudTodo[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || uid),
            text: String(data.text || ''),
            done: Boolean(data.done),
            order: typeof data.order === 'number' ? data.order : 0,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        setTodos(sortTodosForDisplay(rows));
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, todosPath);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      },
    );

    const journalQuery = query(
      collection(db, journalPath),
      where('ownerId', '==', uid),
      limit(50),
    );
    const unsubJournal = onSnapshot(
      journalQuery,
      (snap) => {
        const rows: CloudJournalEntry[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              text: String(data.text || ''),
              dateLabel: String(data.dateLabel || 'Hari ini'),
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
          .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
        setJournal(rows);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, journalPath);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      },
    );

    const notesQuery = query(
      collection(db, notesPath),
      where('ownerId', '==', uid),
      limit(50),
    );
    const unsubNotes = onSnapshot(
      notesQuery,
      (snap) => {
        const rows: CloudStickyNote[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              text: String(data.text ?? ''),
              color: sanitizeNoteColor(String(data.color || 'gold')),
              x: typeof data.x === 'number' ? data.x : 560,
              y: typeof data.y === 'number' ? data.y : 120,
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
          .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
        setNotes(rows);
        setNoteTextDrafts((prev) => {
          const next = { ...prev };
          for (const row of rows) {
            if (!noteDebounceTimers.current[row.id]) {
              next[row.id] = row.text;
            }
          }
          return next;
        });
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, notesPath);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      },
    );

    return () => {
      unsubWs();
      unsubTodos();
      unsubJournal();
      unsubNotes();
      Object.values(noteDebounceTimers.current).forEach((t) => window.clearTimeout(t));
      noteDebounceTimers.current = {};
    };
  }, [authReady, uid, workspaceReady]);

  const localBackup = useMemo(() => (uid ? readLocalWallpaperState() : null), [uid]);
  const hasLocalItemsToMigrate =
    !migratedLocal &&
    Boolean(
      localBackup &&
        ((localBackup.todos && localBackup.todos.length > 0) ||
          (localBackup.journal && localBackup.journal.length > 0) ||
          (localBackup.notes && localBackup.notes.length > 0)),
    );

  // Actions
  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      showToast('Berhasil masuk! Sinkronisasi real-time aktif.');
    } catch (err) {
      console.error(err);
      showToast('Login Google dibatalkan atau gagal.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await logOut();
      showToast('Keluar dari akun cloud.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveDisplayName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;
    const clean = sanitizeDisplayName(nameDraft);
    const path = `users/${uid}`;
    try {
      await updateDoc(doc(db, 'users', uid), {
        displayName: clean,
        updatedAt: serverTimestamp(),
      });
      setEditingName(false);
      showToast('Nama sapaan diperbarui di wallpaper.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  const handleImportLocalToCloud = async () => {
    if (!uid || !localBackup) return;
    setMigrating(true);
    const wsPath = `users/${uid}`;
    try {
      const batch = writeBatch(db);
      const localTodos = (localBackup.todos || []).slice(0, 10);
      localTodos.forEach((item, idx) => {
        const cleanText = sanitizeTodoText(item.text || '');
        if (!cleanText) return;
        const id = makeSafeDocId('todo');
        batch.set(doc(db, `users/${uid}/todos`, id), {
          ownerId: uid,
          text: cleanText,
          done: Boolean(item.done),
          order: clampTodoOrder(idx + 1),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      const localJournal = (localBackup.journal || []).slice(0, 10);
      localJournal.forEach((item) => {
        const cleanText = sanitizeJournalText(item.text || '');
        if (!cleanText) return;
        const id = makeSafeDocId('jrn');
        batch.set(doc(db, `users/${uid}/journal`, id), {
          ownerId: uid,
          text: cleanText,
          dateLabel: sanitizeJournalDateLabel(item.date || 'Hari ini'),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      const localNotes = (localBackup.notes || []).slice(0, 10);
      localNotes.forEach((item) => {
        const id = makeSafeDocId('note');
        const coords = clampNoteCoords(item.x ?? 560, item.y ?? 120);
        batch.set(doc(db, `users/${uid}/notes`, id), {
          ownerId: uid,
          text: sanitizeNoteText(item.text || ''),
          color: sanitizeNoteColor(item.color || 'gold'),
          x: coords.x,
          y: coords.y,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      batch.update(doc(db, 'users', uid), {
        migratedLocal: true,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      showToast('Data lokal wallpaper berhasil disalin ke cloud!');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, wsPath);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    } finally {
      setMigrating(false);
    }
  };

  // --- TODOS ---
  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;
    const clean = sanitizeTodoText(todoDraft);
    if (!clean) return;
    const id = makeSafeDocId('todo');
    const path = `users/${uid}/todos/${id}`;
    const minOrder = todos.length > 0 ? Math.min(...todos.map((t) => t.order)) : 1000;
    const nextOrder = clampTodoOrder(minOrder > 0 ? minOrder - 1 : 0);
    setTodoDraft('');
    try {
      await setDoc(doc(db, `users/${uid}/todos`, id), {
        ownerId: uid,
        text: clean,
        done: false,
        order: nextOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  const handleToggleTodo = async (item: CloudTodo) => {
    if (!uid) return;
    const path = `users/${uid}/todos/${item.id}`;
    try {
      await updateDoc(doc(db, `users/${uid}/todos`, item.id), {
        done: !item.done,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  const handleSaveTodoEdit = async (id: string) => {
    if (!uid) return;
    const clean = sanitizeTodoText(editingTodoText);
    if (!clean) {
      setEditingTodoId(null);
      return;
    }
    const path = `users/${uid}/todos/${id}`;
    setEditingTodoId(null);
    try {
      await updateDoc(doc(db, `users/${uid}/todos`, id), {
        text: clean,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  const handleDeleteTodo = async (id: string) => {
    if (!uid) return;
    const path = `users/${uid}/todos/${id}`;
    try {
      await deleteDoc(doc(db, `users/${uid}/todos`, id));
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  const handleClearCompletedTodos = async () => {
    if (!uid) return;
    const completed = todos.filter((t) => t.done);
    if (completed.length === 0) return;
    const path = `users/${uid}/todos`;
    try {
      const batch = writeBatch(db);
      completed.forEach((item) => {
        batch.delete(doc(db, `users/${uid}/todos`, item.id));
      });
      await batch.commit();
      showToast(`${completed.length} agenda selesai dibersihkan.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  // --- JOURNAL ---
  const handleAddJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;
    const clean = sanitizeJournalText(journalDraft);
    if (!clean) return;
    const id = makeSafeDocId('jrn');
    const path = `users/${uid}/journal/${id}`;
    setJournalDraft('');
    try {
      await setDoc(doc(db, `users/${uid}/journal`, id), {
        ownerId: uid,
        text: clean,
        dateLabel: formatJournalTimestamp(new Date()),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  const handleSaveJournalEdit = async (id: string) => {
    if (!uid) return;
    const clean = sanitizeJournalText(editingJournalText);
    if (!clean) {
      setEditingJournalId(null);
      return;
    }
    const path = `users/${uid}/journal/${id}`;
    setEditingJournalId(null);
    try {
      await updateDoc(doc(db, `users/${uid}/journal`, id), {
        text: clean,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  const handleDeleteJournal = async (id: string) => {
    if (!uid) return;
    const path = `users/${uid}/journal/${id}`;
    try {
      await deleteDoc(doc(db, `users/${uid}/journal`, id));
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  // --- STICKY NOTES ---
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;
    const preset = POSITION_PRESETS.find((p) => p.id === newNotePreset) || POSITION_PRESETS[0];
    const jitter = (notes.length % 4) * 28;
    const coords = clampNoteCoords(preset.x + jitter, preset.y + jitter);
    const id = makeSafeDocId('note');
    const path = `users/${uid}/notes/${id}`;
    const cleanText = sanitizeNoteText(newNoteText);
    setNewNoteText('');
    try {
      await setDoc(doc(db, `users/${uid}/notes`, id), {
        ownerId: uid,
        text: cleanText,
        color: newNoteColor,
        x: coords.x,
        y: coords.y,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Sticky note baru muncul di wallpaper!');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  const persistNoteText = async (noteId: string, nextText: string) => {
    if (!uid) return;
    const existing = notes.find((n) => n.id === noteId);
    const clean = sanitizeNoteText(nextText);
    if (existing && existing.text === clean) return;
    const path = `users/${uid}/notes/${noteId}`;
    try {
      await updateDoc(doc(db, `users/${uid}/notes`, noteId), {
        text: clean,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  const handleNoteTextChange = (noteId: string, value: string) => {
    const capped = sanitizeNoteText(value);
    setNoteTextDrafts((prev) => ({ ...prev, [noteId]: capped }));
    if (noteDebounceTimers.current[noteId]) {
      window.clearTimeout(noteDebounceTimers.current[noteId]);
    }
    noteDebounceTimers.current[noteId] = window.setTimeout(() => {
      delete noteDebounceTimers.current[noteId];
      void persistNoteText(noteId, capped);
    }, 1100);
  };

  const handleNoteTextBlur = (noteId: string) => {
    if (noteDebounceTimers.current[noteId]) {
      window.clearTimeout(noteDebounceTimers.current[noteId]);
      delete noteDebounceTimers.current[noteId];
    }
    const draft = noteTextDrafts[noteId];
    if (typeof draft === 'string') {
      void persistNoteText(noteId, draft);
    }
  };

  const handleNoteColorChange = async (noteId: string, color: NoteColor) => {
    if (!uid) return;
    const path = `users/${uid}/notes/${noteId}`;
    try {
      await updateDoc(doc(db, `users/${uid}/notes`, noteId), {
        color,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!uid) return;
    if (noteDebounceTimers.current[noteId]) {
      window.clearTimeout(noteDebounceTimers.current[noteId]);
      delete noteDebounceTimers.current[noteId];
    }
    const path = `users/${uid}/notes/${noteId}`;
    try {
      await deleteDoc(doc(db, `users/${uid}/notes`, noteId));
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    }
  };

  const filteredTodos = useMemo(() => {
    if (todoFilter === 'active') return todos.filter((t) => !t.done);
    if (todoFilter === 'done') return todos.filter((t) => t.done);
    return todos;
  }, [todos, todoFilter]);

  const filteredJournal = useMemo(() => {
    const q = journalSearch.trim().toLowerCase();
    if (!q) return journal;
    return journal.filter(
      (j) => j.text.toLowerCase().includes(q) || j.dateLabel.toLowerCase().includes(q),
    );
  }, [journal, journalSearch]);

  const doneCount = useMemo(() => todos.filter((t) => t.done).length, [todos]);

  return (
    <div className="min-h-screen bg-[#0D1124] text-[#EDF1FC] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#11152A]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#F2C94C]/15 border border-[#F2C94C]/40 flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5 text-[#F2C94C]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#EDF1FC] truncate">
                Kelola Ruang Fokus
              </h1>
              <p className="text-xs text-[#9BA5C9] truncate">
                Atur Note, Agenda Harian &amp; Jurnal — otomatis sinkron ke wallpaper
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/15 bg-[#192040] hover:bg-[#222B54] text-xs sm:text-sm font-medium text-[#EDF1FC] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#F2C94C]" />
              <span>Buka Wallpaper</span>
            </a>

            {authReady && user ? (
              <div className="flex items-center gap-2">
                <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#162826] border border-[#5CA978]/40 text-xs text-[#8BD494]">
                  <span className="w-2 h-2 rounded-full bg-[#8BD494]" />
                  <span>Tersinkron Live</span>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/15 bg-transparent hover:bg-white/5 text-xs sm:text-sm text-[#B8C2E0] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={authBusy || !authReady}
                data-testid="google-signin-btn"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md bg-[#F2C94C] hover:brightness-105 text-[#11152A] font-semibold text-xs sm:text-sm transition cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>Masuk Google</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {!authReady ? (
          <div className="py-24 text-center text-sm text-[#9BA5C9]">
            Menyiapkan koneksi sinkronisasi cloud...
          </div>
        ) : !user ? (
          /* Signed-out Landing State */
          <div className="max-w-3xl mx-auto py-8 sm:py-14">
            <div className="bg-[#151B36] border border-white/10 rounded-xl p-6 sm:p-8 shadow-xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F2C94C] mb-3">
                <Cloud className="w-4 h-4" />
                <span>Sinkronisasi Web &amp; Desktop Wallpaper</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#EDF1FC] leading-tight mb-3">
                Kelola Note, Agenda &amp; Jurnal dari Mana Saja
              </h2>
              <p className="text-sm sm:text-base text-[#B5C0E0] leading-relaxed mb-6">
                Masuk dengan akun Google yang sama di halaman ini dan di wallpaper desktop Anda.
                Setiap catatan tempel, tugas harian, dan jurnal yang Anda ubah di web akan langsung
                tersimpan di cloud dan otomatis muncul di wallpaper secara real-time.
              </p>

              <div className="flex flex-wrap items-center gap-3 mb-8">
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={authBusy}
                  data-testid="hero-google-signin-btn"
                  className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-lg bg-[#F2C94C] hover:brightness-105 text-[#11152A] font-bold text-sm transition cursor-pointer disabled:opacity-60"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{authBusy ? 'Menghubungkan...' : 'Masuk dengan Google untuk Mulai'}</span>
                </button>
                <a
                  href="/"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/15 bg-[#1B2244] hover:bg-[#232C56] text-sm font-medium text-[#EDF1FC] transition"
                >
                  <span>Kembali ke Wallpaper</span>
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-white/10">
                <div className="rounded-lg bg-[#11152A] border border-white/8 p-4">
                  <StickyNoteIcon className="w-5 h-5 text-[#F2C94C] mb-2" />
                  <h3 className="text-sm font-semibold text-[#EDF1FC] mb-1">Sticky Notes (Note)</h3>
                  <p className="text-xs text-[#9BA5C9] leading-relaxed">
                    Tambah, edit teks, ganti warna catatan, dan atur posisinya di layar wallpaper.
                  </p>
                </div>
                <div className="rounded-lg bg-[#11152A] border border-white/8 p-4">
                  <CheckSquare className="w-5 h-5 text-[#8BD494] mb-2" />
                  <h3 className="text-sm font-semibold text-[#EDF1FC] mb-1">Agenda Harian</h3>
                  <p className="text-xs text-[#9BA5C9] leading-relaxed">
                    Susun daftar tugas harian, centang progres selesai, dan sinkron otomatis.
                  </p>
                </div>
                <div className="rounded-lg bg-[#11152A] border border-white/8 p-4">
                  <BookOpen className="w-5 h-5 text-[#7AB8F5] mb-2" />
                  <h3 className="text-sm font-semibold text-[#EDF1FC] mb-1">Jurnal Harian</h3>
                  <p className="text-xs text-[#9BA5C9] leading-relaxed">
                    Catat refleksi dan progres harian Anda dari web dan tersimpan permanen.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Signed-in Live Dashboard */
          <div className="space-y-5">
            {/* Compact Account & Greeting Strip */}
            <div className="bg-[#151B36] border border-white/10 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 min-w-0">
                <span className="text-xs text-[#9BA5C9]">Sapaan di Wallpaper:</span>
                {editingName ? (
                  <form onSubmit={handleSaveDisplayName} className="inline-flex items-center gap-1.5">
                    <input
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      maxLength={BLUEPRINT_LIMITS.DISPLAY_NAME_MAX}
                      className="px-2.5 py-1 rounded bg-[#0D1124] border border-[#F2C94C]/60 text-xs text-[#EDF1FC] focus:outline-none w-36"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded bg-[#F2C94C] text-[#11152A] text-xs font-semibold cursor-pointer"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingName(false);
                        setNameDraft(displayName);
                      }}
                      className="p-1 text-[#9BA5C9] hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingName(true)}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#F2C94C] hover:underline cursor-pointer"
                  >
                    <span>{displayName}</span>
                    <Pencil className="w-3 h-3 opacity-75" />
                  </button>
                )}
                <span className="text-xs text-[#7E89B0] hidden sm:inline">
                  · Akun: {user.email}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs text-[#9BA5C9]">
                <span>{notes.length} Note</span>
                <span>·</span>
                <span>
                  {doneCount}/{todos.length} Agenda
                </span>
                <span>·</span>
                <span>{journal.length} Jurnal</span>
              </div>
            </div>

            {/* One-time local import banner if local browser data exists */}
            {hasLocalItemsToMigrate && (
              <div className="bg-[#232018] border border-[#F2C94C]/40 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-[#F4E6B8]">
                  Ditemukan catatan, agenda, atau jurnal lokal di browser ini. Ingin langsung
                  disalin ke cloud agar sinkron di semua perangkat?
                </p>
                <button
                  type="button"
                  onClick={handleImportLocalToCloud}
                  disabled={migrating}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#F2C94C] text-[#11152A] text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{migrating ? 'Menyalin...' : 'Salin Data Lokal ke Cloud'}</span>
                </button>
              </div>
            )}

            {/* 3-Column Live Management Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
              {/* COLUMN 1: STICKY NOTES (NOTE) */}
              <section
                aria-label="Kelola Sticky Notes"
                className="bg-[#151B36] border border-white/10 rounded-xl p-4 sm:p-5 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <StickyNoteIcon className="w-4 h-4 text-[#F2C94C]" />
                    <h2 className="text-sm font-bold uppercase tracking-wider text-[#EDF1FC]">
                      Sticky Notes (Note)
                    </h2>
                  </div>
                  <span className="text-xs text-[#9BA5C9]">{notes.length} aktif</span>
                </div>

                {/* Add Note Form */}
                <form
                  onSubmit={handleAddNote}
                  className="rounded-lg bg-[#0F142B] border border-white/10 p-3 space-y-2.5"
                >
                  <textarea
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.NOTE_TEXT_MAX}
                    rows={3}
                    placeholder="Tulis isi sticky note baru untuk wallpaper..."
                    className="w-full bg-transparent text-sm text-[#EDF1FC] placeholder-[#7B86AD] resize-none focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/8">
                    <div className="flex items-center gap-1.5" role="group" aria-label="Pilih warna note">
                      {BLUEPRINT_LIMITS.NOTE_COLORS.map((clr) => (
                        <button
                          key={clr}
                          type="button"
                          onClick={() => setNewNoteColor(clr)}
                          title={COLOR_STYLES[clr].label}
                          aria-label={`Warna ${COLOR_STYLES[clr].label}`}
                          className={`w-5 h-5 rounded-full ${COLOR_STYLES[clr].swatch} cursor-pointer transition-transform ${
                            newNoteColor === clr
                              ? 'ring-2 ring-white scale-110'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={newNotePreset}
                        onChange={(e) =>
                          setNewNotePreset(e.target.value as (typeof POSITION_PRESETS)[number]['id'])
                        }
                        aria-label="Posisi note di wallpaper"
                        className="bg-[#192040] border border-white/15 rounded px-2 py-1 text-xs text-[#DCE3FA] focus:outline-none"
                      >
                        {POSITION_PRESETS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#F2C94C] hover:brightness-105 text-[#11152A] font-semibold text-xs cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah</span>
                      </button>
                    </div>
                  </div>
                </form>

                {/* Active Notes List */}
                <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                  {notes.length === 0 ? (
                    <div className="text-center py-8 text-xs text-[#8D98BE] border border-dashed border-white/10 rounded-lg">
                      Belum ada sticky note. Tambahkan catatan di atas agar tampil mengambang di
                      wallpaper Anda.
                    </div>
                  ) : (
                    notes.map((note) => {
                      const style = COLOR_STYLES[note.color] || COLOR_STYLES.gold;
                      const draftVal =
                        noteTextDrafts[note.id] !== undefined ? noteTextDrafts[note.id] : note.text;
                      return (
                        <div
                          key={note.id}
                          className={`rounded-lg border ${style.bg} ${style.border} p-3 space-y-2 transition-colors`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {BLUEPRINT_LIMITS.NOTE_COLORS.map((clr) => (
                                <button
                                  key={clr}
                                  type="button"
                                  onClick={() => handleNoteColorChange(note.id, clr)}
                                  aria-label={`Ubah warna ke ${COLOR_STYLES[clr].label}`}
                                  className={`w-3.5 h-3.5 rounded-full ${COLOR_STYLES[clr].swatch} cursor-pointer ${
                                    note.color === clr ? 'ring-2 ring-white' : 'opacity-60 hover:opacity-100'
                                  }`}
                                />
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteNote(note.id)}
                              aria-label="Hapus sticky note"
                              className="p-1 rounded text-white/60 hover:text-[#F28B82] hover:bg-black/20 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <textarea
                            value={draftVal}
                            onChange={(e) => handleNoteTextChange(note.id, e.target.value)}
                            onBlur={() => handleNoteTextBlur(note.id)}
                            maxLength={BLUEPRINT_LIMITS.NOTE_TEXT_MAX}
                            rows={3}
                            placeholder="Tulis catatan..."
                            className="w-full bg-black/15 rounded p-2 text-xs sm:text-sm text-[#F4F6FD] placeholder-white/40 resize-y focus:outline-none focus:ring-1 focus:ring-white/30"
                          />
                          <div className="flex items-center justify-between text-[11px] text-white/55">
                            <span>
                              Posisi: {Math.round(note.x)}, {Math.round(note.y)}
                            </span>
                            <span>
                              {draftVal.length}/{BLUEPRINT_LIMITS.NOTE_TEXT_MAX}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* COLUMN 2: AGENDA HARIAN */}
              <section
                aria-label="Kelola Agenda Harian"
                className="bg-[#151B36] border border-white/10 rounded-xl p-4 sm:p-5 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-[#8BD494]" />
                    <h2 className="text-sm font-bold uppercase tracking-wider text-[#EDF1FC]">
                      Agenda Harian
                    </h2>
                  </div>
                  <span className="text-xs text-[#9BA5C9]">
                    {doneCount}/{todos.length} selesai
                  </span>
                </div>

                {/* Add Todo Form */}
                <form onSubmit={handleAddTodo} className="flex gap-2">
                  <input
                    type="text"
                    value={todoDraft}
                    onChange={(e) => setTodoDraft(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.TODO_TEXT_MAX}
                    placeholder="Tambah tugas harian baru..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#0F142B] border border-white/10 text-sm text-[#EDF1FC] placeholder-[#7B86AD] focus:outline-none focus:border-[#F2C94C]/60"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#F2C94C] hover:brightness-105 text-[#11152A] font-semibold text-xs sm:text-sm cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah</span>
                  </button>
                </form>

                {/* Filter Tabs + Clear Completed */}
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex rounded-md bg-[#0F142B] border border-white/10 p-0.5 text-xs">
                    {(['all', 'active', 'done'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setTodoFilter(tab)}
                        className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                          todoFilter === tab
                            ? 'bg-[#F2C94C] text-[#11152A] font-semibold'
                            : 'text-[#9BA5C9] hover:text-white'
                        }`}
                      >
                        {tab === 'all' ? 'Semua' : tab === 'active' ? 'Aktif' : 'Selesai'}
                      </button>
                    ))}
                  </div>

                  {doneCount > 0 && (
                    <button
                      type="button"
                      onClick={handleClearCompletedTodos}
                      className="text-xs text-[#F28B82] hover:underline cursor-pointer"
                    >
                      Hapus selesai
                    </button>
                  )}
                </div>

                {/* Todo List */}
                <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                  {filteredTodos.length === 0 ? (
                    <div className="text-center py-8 text-xs text-[#8D98BE] border border-dashed border-white/10 rounded-lg">
                      {todoFilter === 'all'
                        ? 'Belum ada agenda harian.'
                        : 'Tidak ada agenda pada filter ini.'}
                    </div>
                  ) : (
                    filteredTodos.map((item) => {
                      const isEditing = editingTodoId === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`rounded-lg border px-3 py-2.5 flex items-center gap-2.5 transition-colors ${
                            item.done
                              ? 'bg-[#11172E]/70 border-white/5 opacity-75'
                              : 'bg-[#192042] border-white/10'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleTodo(item)}
                            aria-label={item.done ? 'Tandai belum selesai' : 'Tandai selesai'}
                            className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              item.done
                                ? 'bg-[#8BD494] border-[#8BD494] text-[#11152A]'
                                : 'border-white/30 hover:border-[#F2C94C]'
                            }`}
                          >
                            {item.done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </button>

                          {isEditing ? (
                            <input
                              type="text"
                              value={editingTodoText}
                              onChange={(e) => setEditingTodoText(e.target.value)}
                              maxLength={BLUEPRINT_LIMITS.TODO_TEXT_MAX}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void handleSaveTodoEdit(item.id);
                                if (e.key === 'Escape') setEditingTodoId(null);
                              }}
                              onBlur={() => void handleSaveTodoEdit(item.id)}
                              autoFocus
                              className="flex-1 min-w-0 bg-[#0D1124] border border-[#F2C94C]/60 rounded px-2 py-0.5 text-sm text-[#EDF1FC] focus:outline-none"
                            />
                          ) : (
                            <span
                              className={`flex-1 min-w-0 text-sm break-words ${
                                item.done ? 'line-through text-[#8B95B8]' : 'text-[#EDF1FC]'
                              }`}
                            >
                              {item.text}
                            </span>
                          )}

                          <div className="flex items-center gap-1 shrink-0">
                            {!isEditing && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTodoId(item.id);
                                  setEditingTodoText(item.text);
                                }}
                                aria-label="Edit agenda"
                                className="p-1 text-[#8D98BE] hover:text-[#F2C94C] cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteTodo(item.id)}
                              aria-label="Hapus agenda"
                              className="p-1 text-[#8D98BE] hover:text-[#F28B82] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* COLUMN 3: JURNAL HARIAN */}
              <section
                aria-label="Kelola Jurnal Harian"
                className="bg-[#151B36] border border-white/10 rounded-xl p-4 sm:p-5 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#7AB8F5]" />
                    <h2 className="text-sm font-bold uppercase tracking-wider text-[#EDF1FC]">
                      Jurnal Harian
                    </h2>
                  </div>
                  <span className="text-xs text-[#9BA5C9]">{journal.length} catatan</span>
                </div>

                {/* Add Journal Form */}
                <form
                  onSubmit={handleAddJournal}
                  className="rounded-lg bg-[#0F142B] border border-white/10 p-3 space-y-2.5"
                >
                  <textarea
                    value={journalDraft}
                    onChange={(e) => setJournalDraft(e.target.value)}
                    maxLength={BLUEPRINT_LIMITS.JOURNAL_TEXT_MAX}
                    rows={3}
                    placeholder="Tulis progres, ide, atau refleksi hari ini..."
                    className="w-full bg-transparent text-sm text-[#EDF1FC] placeholder-[#7B86AD] resize-none focus:outline-none"
                  />
                  <div className="flex items-center justify-between pt-2 border-t border-white/8">
                    <span className="text-[11px] text-[#7E89B0]">
                      {journalDraft.length}/{BLUEPRINT_LIMITS.JOURNAL_TEXT_MAX}
                    </span>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#F2C94C] hover:brightness-105 text-[#11152A] font-semibold text-xs cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Simpan Jurnal</span>
                    </button>
                  </div>
                </form>

                {/* Search Journal */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#7E89B0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={journalSearch}
                    onChange={(e) => setJournalSearch(e.target.value)}
                    placeholder="Cari catatan jurnal..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#0F142B] border border-white/10 text-xs text-[#EDF1FC] placeholder-[#7B86AD] focus:outline-none focus:border-[#7AB8F5]/60"
                  />
                </div>

                {/* Journal Entries List */}
                <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                  {filteredJournal.length === 0 ? (
                    <div className="text-center py-8 text-xs text-[#8D98BE] border border-dashed border-white/10 rounded-lg">
                      {journal.length === 0
                        ? 'Belum ada catatan jurnal harian.'
                        : 'Tidak ada catatan yang cocok dengan pencarian.'}
                    </div>
                  ) : (
                    filteredJournal.map((entry) => {
                      const isEditing = editingJournalId === entry.id;
                      return (
                        <div
                          key={entry.id}
                          className="rounded-lg bg-[#192042] border border-white/10 p-3 space-y-1.5"
                        >
                          {isEditing ? (
                            <div className="space-y-2">
                              <textarea
                                value={editingJournalText}
                                onChange={(e) => setEditingJournalText(e.target.value)}
                                maxLength={BLUEPRINT_LIMITS.JOURNAL_TEXT_MAX}
                                rows={3}
                                autoFocus
                                className="w-full bg-[#0D1124] border border-[#F2C94C]/60 rounded p-2 text-xs sm:text-sm text-[#EDF1FC] resize-none focus:outline-none"
                              />
                              <div className="flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingJournalId(null)}
                                  className="px-2.5 py-1 rounded text-xs text-[#9BA5C9] hover:text-white cursor-pointer"
                                >
                                  Batal
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleSaveJournalEdit(entry.id)}
                                  className="px-2.5 py-1 rounded bg-[#F2C94C] text-[#11152A] font-semibold text-xs cursor-pointer"
                                >
                                  Simpan
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <p className="text-sm text-[#EDF1FC] leading-relaxed whitespace-pre-wrap break-words">
                                {entry.text}
                              </p>
                              <div className="flex items-center justify-between pt-1">
                                <span className="text-[11px] text-[#8E9AC2]">{entry.dateLabel}</span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingJournalId(entry.id);
                                      setEditingJournalText(entry.text);
                                    }}
                                    aria-label="Edit jurnal"
                                    className="p-1 text-[#8D98BE] hover:text-[#F2C94C] cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteJournal(entry.id)}
                                    aria-label="Hapus jurnal"
                                    className="p-1 text-[#8D98BE] hover:text-[#F28B82] cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </div>
          </div>
        )}
      </main>

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#192042] border border-[#F2C94C]/60 text-xs sm:text-sm text-[#EDF1FC] shadow-2xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
