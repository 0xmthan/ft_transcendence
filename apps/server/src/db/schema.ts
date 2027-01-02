// database tables
// after changing this file run, from the repo root:
//   pnpm --filter @ft/server db:generate
//   pnpm --filter @ft/server db:migrate
//   pnpm db:diagram   (redraws the diagram in README.md > Database Schema;
//                      a /** note */ right above a column shows next to it there)
import { relations, sql, type AnyColumn } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const lower = (column: AnyColumn) => sql`lower(${column})`;

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

// ---------- users ----------

export const users = pgTable(
  'users',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    email: text().notNull().unique(),
    username: text().notNull(),
    /** null for OAuth-only accounts */
    passwordHash: text('password_hash'),
    /** null if not linked with GitHub */
    githubId: text('github_id').unique(),
    /** encrypted TOTP secret, null when 2FA is not set up */
    totpSecret: text('totp_secret'),
    /** true only after first valid code check */
    totpEnabled: boolean('totp_enabled').notNull().default(false),
    /** last accepted 30s TOTP step */
    totpLastStep: integer('totp_last_step'),
    // file name made by the server (#71)
    /** null = default avatar */
    avatarPath: text('avatar_path'),
    // character customization hash chosen on the client (#66)
    /** null = default character */
    characterHash: text('character_hash'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    updatedAt: timestamptz('updated_at')
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex('users_username_lower_unique').on(lower(t.username)),
    check('users_totp_secret_required', sql`NOT ${t.totpEnabled} OR ${t.totpSecret} IS NOT NULL`),
    check('users_auth_method_required', sql`${t.passwordHash} IS NOT NULL OR ${t.githubId} IS NOT NULL`),
  ],
);

// one-time backup codes for 2FA; stored as keyed HMAC-SHA256 hashes
export const userRecoveryCodes = pgTable(
  'user_recovery_codes',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** HMAC-SHA256 hash of a one-time recovery code */
    codeHash: text('code_hash').notNull(),
    /** set when the code is consumed */
    usedAt: timestamptz('used_at'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [
    unique('user_recovery_codes_user_hash_unique').on(t.userId, t.codeHash),
    index('user_recovery_codes_user_idx').on(t.userId),
  ],
);

// ---------- api keys ----------

// one key per user for the public API (#129); a new key replaces the old one, revoking deletes the row
export const apiKeys = pgTable('api_keys', {
  userId: integer('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  /** SHA-256 of the key, the key itself is never stored */
  keyHash: text('key_hash').notNull().unique(),
  createdAt: timestamptz('created_at').notNull().defaultNow(),
});

// ---------- friendships ----------

// a declined or cancelled request is deleted, so the pair can try again later
export const friendshipStatus = pgEnum('friendship_status', ['pending', 'accepted']);

export const friendships = pgTable(
  'friendships',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    requesterId: integer('requester_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    addresseeId: integer('addressee_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: friendshipStatus().notNull().default('pending'),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    /** set when accepted */
    acceptedAt: timestamptz('accepted_at'),
  },
  (t) => [
    check('friendships_not_self', sql`${t.requesterId} <> ${t.addresseeId}`),
    check('friendships_accepted_at', sql`(${t.status} = 'accepted') = (${t.acceptedAt} IS NOT NULL)`),
    // one row per pair in either direction: A→B and B→A cannot both exist
    uniqueIndex('friendships_pair_unique').on(
      sql`least(${t.requesterId}, ${t.addresseeId})`,
      sql`greatest(${t.requesterId}, ${t.addresseeId})`,
    ),
    index('friendships_requester_idx').on(t.requesterId),
    index('friendships_addressee_idx').on(t.addresseeId),
  ],
);

// ---------- matches ----------

export const matchMode = pgEnum('match_mode', ['coop', 'duel']);
// coop: the whole team wins or loses together; duel: win, loss or draw
export const matchResult = pgEnum('match_result', ['win', 'loss', 'draw']);

export const matches = pgTable(
  'matches',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    // unique so a match can't be saved twice
    /** given by the game server when the match starts */
    gameId: uuid('game_id').notNull().unique(),
    mode: matchMode().notNull(),
    startedAt: timestamptz('started_at').notNull(),
    endedAt: timestamptz('ended_at').notNull(),
    durationSeconds: integer('duration_seconds').notNull(),
  },
  (t) => [
    check('matches_duration_positive', sql`${t.durationSeconds} >= 0`),
    check('matches_ended_after_start', sql`${t.endedAt} >= ${t.startedAt}`),
    index('matches_ended_at_idx').on(t.endedAt),
  ],
);

export const matchPlayers = pgTable(
  'match_players',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    matchId: integer('match_id')
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    // the others keep the match in their history
    /** null if the account was deleted */
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    result: matchResult().notNull(),
    // #74
    /** left before the end: a loss and no XP */
    leftEarly: boolean('left_early').notNull().default(false),
    xpEarned: integer('xp_earned').notNull().default(0),
    enemiesKilled: integer('enemies_killed').notNull().default(0),
    spiritShards: integer('spirit_shards').notNull().default(0),
    woodBurned: integer('wood_burned').notNull().default(0),
    rescues: integer().notNull().default(0),
    snowballHits: integer('snowball_hits').notNull().default(0),
  },
  (t) => [
    unique('match_players_match_user_unique').on(t.matchId, t.userId),
    index('match_players_user_idx').on(t.userId),
    check(
      'match_players_stats_positive',
      sql`${t.xpEarned} >= 0 AND ${t.enemiesKilled} >= 0 AND ${t.spiritShards} >= 0 AND ${t.woodBurned} >= 0 AND ${t.rescues} >= 0 AND ${t.snowballHits} >= 0`,
    ),
    check('match_players_left_early_no_xp', sql`NOT ${t.leftEarly} OR ${t.xpEarned} = 0`),
  ],
);

// ---------- progression ----------

// lifetime totals; the row is created on the user's first finished match (upsert),
// so a user without a row has played nothing. level = floor(xp / 200)
export const userStats = pgTable(
  'user_stats',
  {
    userId: integer('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** level = floor(xp / 200) */
    xp: integer().notNull().default(0),
    matchesPlayed: integer('matches_played').notNull().default(0),
    wins: integer().notNull().default(0),
    enemiesKilled: integer('enemies_killed').notNull().default(0),
    spiritShards: integer('spirit_shards').notNull().default(0),
    woodBurned: integer('wood_burned').notNull().default(0),
    rescues: integer().notNull().default(0),
    snowballHits: integer('snowball_hits').notNull().default(0),
    updatedAt: timestamptz('updated_at')
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check(
      'user_stats_positive',
      sql`${t.xp} >= 0 AND ${t.matchesPlayed} >= 0 AND ${t.wins} >= 0 AND ${t.wins} <= ${t.matchesPlayed} AND ${t.enemiesKilled} >= 0 AND ${t.spiritShards} >= 0 AND ${t.woodBurned} >= 0 AND ${t.rescues} >= 0 AND ${t.snowballHits} >= 0`,
    ),
    // leaderboards (#76): user_id breaks ties so the order is always the same
    index('user_stats_xp_idx').on(t.xp.desc(), t.userId),
    index('user_stats_wins_idx').on(t.wins.desc(), t.userId),
  ],
);

// names, rules and icons live in code; adding a badge means adding a value here
export const badge = pgEnum('badge', [
  'keeper_of_the_flame',
  'wood_hoarder',
  'frost_hunter',
  'rescuer',
  'snowball_sharpshooter',
]);

export const userBadges = pgTable(
  'user_badges',
  {
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    badge: badge().notNull(),
    unlockedAt: timestamptz('unlocked_at').notNull().defaultNow(),
    // for the end-of-round screen
    /** match that unlocked it, null if deleted */
    matchId: integer('match_id').references(() => matches.id, { onDelete: 'set null' }),
  },
  // one row per user and badge: the same badge can't be unlocked twice
  (t) => [primaryKey({ columns: [t.userId, t.badge] })],
);

// ---------- relations (for db.query) ----------

export const usersRelations = relations(users, ({ one, many }) => ({
  stats: one(userStats),
  badges: many(userBadges),
  recoveryCodes: many(userRecoveryCodes),
  matchPlayers: many(matchPlayers),
  sentFriendRequests: many(friendships, { relationName: 'requester' }),
  receivedFriendRequests: many(friendships, { relationName: 'addressee' }),
}));

export const userRecoveryCodesRelations = relations(userRecoveryCodes, ({ one }) => ({
  user: one(users, {
    fields: [userRecoveryCodes.userId],
    references: [users.id],
  }),
}));

export const friendshipsRelations = relations(friendships, ({ one }) => ({
  requester: one(users, {
    fields: [friendships.requesterId],
    references: [users.id],
    relationName: 'requester',
  }),
  addressee: one(users, {
    fields: [friendships.addresseeId],
    references: [users.id],
    relationName: 'addressee',
  }),
}));

export const matchesRelations = relations(matches, ({ many }) => ({
  players: many(matchPlayers),
}));

export const matchPlayersRelations = relations(matchPlayers, ({ one }) => ({
  match: one(matches, { fields: [matchPlayers.matchId], references: [matches.id] }),
  user: one(users, { fields: [matchPlayers.userId], references: [users.id] }),
}));

export const userStatsRelations = relations(userStats, ({ one }) => ({
  user: one(users, { fields: [userStats.userId], references: [users.id] }),
}));

export const userBadgesRelations = relations(userBadges, ({ one }) => ({
  user: one(users, { fields: [userBadges.userId], references: [users.id] }),
  match: one(matches, { fields: [userBadges.matchId], references: [matches.id] }),
}));

// ---------- types ----------

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type UserRecoveryCode = typeof userRecoveryCodes.$inferSelect;
export type Friendship = typeof friendships.$inferSelect;
export type Match = typeof matches.$inferSelect;
export type MatchPlayer = typeof matchPlayers.$inferSelect;
export type UserStats = typeof userStats.$inferSelect;
export type UserBadge = typeof userBadges.$inferSelect;
export type Badge = (typeof badge.enumValues)[number];
