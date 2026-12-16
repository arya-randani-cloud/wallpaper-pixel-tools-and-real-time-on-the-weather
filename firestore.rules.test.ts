import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  BLUEPRINT_LIMITS,
  clampNoteCoords,
  clampTodoOrder,
  evaluateStickyNoteUpdateRule,
  evaluateTodoCreateRule,
  formatJournalTimestamp,
  isValidFirestoreId,
  makeSafeDocId,
  sanitizeDisplayName,
  sanitizeJournalText,
  sanitizeNoteColor,
  sanitizeNoteText,
  sanitizeTodoText,
  sortTodosForDisplay,
} from './src/utils/cloudSyncLogic.ts';

const NOW = 1765872000000;
const VALID_CTX = {
  auth: { uid: 'user_abc123', emailVerified: true },
  workspaceExists: true,
  workspaceOwnerId: 'user_abc123',
  serverTimeMs: NOW,
};

test('firestore.rules contains required Eight-Pillar security gates and matches blueprint limits', () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8');
  assert.match(rules, /rules_version\s*=\s*'2'/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /hasWorkspaceMasterGate\(userId\)/);
  assert.match(rules, /data\.text\.size\(\) <= 120/);
  assert.match(rules, /data\.text\.size\(\) <= 280/);
  assert.match(rules, /data\.text\.size\(\) <= 500/);
  assert.match(rules, /resource\.data\.ownerId == request\.auth\.uid/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly/);
});

test('Dirty Dozen adversarial payloads are rejected while valid payloads pass', () => {
  const validTodo = {
    ownerId: 'user_abc123',
    text: 'Selesaikan laporan bab 3',
    done: false,
    order: 1,
    createdAt: NOW,
    updatedAt: NOW,
  };

  assert.equal(evaluateTodoCreateRule(VALID_CTX, 'user_abc123', 'todo_1', validTodo), true);

  // 1. Unauthenticated request
  assert.equal(evaluateTodoCreateRule({ ...VALID_CTX, auth: null }, 'user_abc123', 'todo_1', validTodo), false);
  // 2. Unverified email
  assert.equal(
    evaluateTodoCreateRule({ ...VALID_CTX, auth: { uid: 'user_abc123', emailVerified: false } }, 'user_abc123', 'todo_1', validTodo),
    false,
  );
  // 3. Cross-user write
  assert.equal(
    evaluateTodoCreateRule({ ...VALID_CTX, auth: { uid: 'user_evil', emailVerified: true } }, 'user_abc123', 'todo_1', validTodo),
    false,
  );
  // 4. Owner field tampering
  assert.equal(
    evaluateTodoCreateRule(VALID_CTX, 'user_abc123', 'todo_1', { ...validTodo, ownerId: 'user_other' }),
    false,
  );
  // 5. Shadow/ghost field injection
  assert.equal(
    evaluateTodoCreateRule(VALID_CTX, 'user_abc123', 'todo_1', { ...validTodo, isAdmin: true }),
    false,
  );
  // 6. Orphaned subcollection write (workspace missing)
  assert.equal(
    evaluateTodoCreateRule({ ...VALID_CTX, workspaceExists: false }, 'user_abc123', 'todo_1', validTodo),
    false,
  );
  // 7. ID poisoning
  assert.equal(evaluateTodoCreateRule(VALID_CTX, 'user_abc123', '../evil$id', validTodo), false);
  assert.equal(evaluateTodoCreateRule(VALID_CTX, 'user_abc123', 'a'.repeat(129), validTodo), false);
  // 8. String overflow (>120 chars)
  assert.equal(
    evaluateTodoCreateRule(VALID_CTX, 'user_abc123', 'todo_1', { ...validTodo, text: 'x'.repeat(121) }),
    false,
  );
  // 9. Client timestamp forgery
  assert.equal(
    evaluateTodoCreateRule(VALID_CTX, 'user_abc123', 'todo_1', { ...validTodo, createdAt: NOW - 5000 }),
    false,
  );

  // 10 & 11. Immortal field mutation & value poisoning on sticky note update
  const existingNote = {
    ownerId: 'user_abc123',
    text: 'Catatan lama',
    color: 'gold',
    x: 360,
    y: 120,
    createdAt: NOW - 10000,
    updatedAt: NOW - 5000,
  };
  assert.equal(
    evaluateStickyNoteUpdateRule(VALID_CTX, 'user_abc123', 'note_1', existingNote, {
      ...existingNote,
      text: 'Catatan baru',
      updatedAt: NOW,
    }),
    true,
  );
  assert.equal(
    evaluateStickyNoteUpdateRule(VALID_CTX, 'user_abc123', 'note_1', existingNote, {
      ...existingNote,
      createdAt: NOW,
      updatedAt: NOW,
    }),
    false,
  );
  assert.equal(
    evaluateStickyNoteUpdateRule(VALID_CTX, 'user_abc123', 'note_1', existingNote, {
      ...existingNote,
      color: 'neon_rainbow',
      updatedAt: NOW,
    }),
    false,
  );
  assert.equal(
    evaluateStickyNoteUpdateRule(VALID_CTX, 'user_abc123', 'note_1', existingNote, {
      ...existingNote,
      x: -50,
      updatedAt: NOW,
    }),
    false,
  );
});

test('Sanitizers enforce blueprint max lengths, safe IDs, and deterministic sorting', () => {
  assert.equal(isValidFirestoreId(makeSafeDocId('todo')), true);
  assert.equal(sanitizeDisplayName('   '), 'Kawan');
  assert.equal(sanitizeTodoText('   '), null);
  assert.equal(sanitizeTodoText('a'.repeat(200))?.length, BLUEPRINT_LIMITS.TODO_TEXT_MAX);
  assert.equal(sanitizeJournalText('b'.repeat(400))?.length, BLUEPRINT_LIMITS.JOURNAL_TEXT_MAX);
  assert.equal(sanitizeNoteText('c'.repeat(700)).length, BLUEPRINT_LIMITS.NOTE_TEXT_MAX);
  assert.equal(sanitizeNoteColor('invalid'), 'gold');
  assert.deepEqual(clampNoteCoords(-10, 9999), { x: 0, y: 3000 });
  assert.equal(clampTodoOrder(-5), 0);
  assert.match(formatJournalTimestamp(new Date(2026, 11, 16, 9, 5)), /^16 Des, 09:05$/);

  const sorted = sortTodosForDisplay([
    { done: true, order: 1 },
    { done: false, order: 3 },
    { done: false, order: 2 },
  ]);
  assert.deepEqual(
    sorted.map((x) => x.order),
    [2, 3, 1],
  );
});
