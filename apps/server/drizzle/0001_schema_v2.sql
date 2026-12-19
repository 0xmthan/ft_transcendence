CREATE TYPE "public"."badge" AS ENUM('keeper_of_the_flame', 'wood_hoarder', 'frost_hunter', 'rescuer', 'snowball_sharpshooter');--> statement-breakpoint
CREATE TYPE "public"."friendship_status" AS ENUM('pending', 'accepted');--> statement-breakpoint
CREATE TYPE "public"."match_mode" AS ENUM('coop', 'duel');--> statement-breakpoint
CREATE TYPE "public"."match_result" AS ENUM('win', 'loss', 'draw');--> statement-breakpoint
CREATE TABLE "friendships" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "friendships_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"requester_id" integer NOT NULL,
	"addressee_id" integer NOT NULL,
	"status" "friendship_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"accepted_at" timestamp with time zone,
	CONSTRAINT "friendships_not_self" CHECK ("friendships"."requester_id" <> "friendships"."addressee_id"),
	CONSTRAINT "friendships_accepted_at" CHECK (("friendships"."status" = 'accepted') = ("friendships"."accepted_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "match_players" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "match_players_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"match_id" integer NOT NULL,
	"user_id" integer,
	"result" "match_result" NOT NULL,
	"left_early" boolean DEFAULT false NOT NULL,
	"xp_earned" integer DEFAULT 0 NOT NULL,
	"enemies_killed" integer DEFAULT 0 NOT NULL,
	"spirit_shards" integer DEFAULT 0 NOT NULL,
	"wood_burned" integer DEFAULT 0 NOT NULL,
	"rescues" integer DEFAULT 0 NOT NULL,
	"snowball_hits" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "match_players_match_user_unique" UNIQUE("match_id","user_id"),
	CONSTRAINT "match_players_stats_positive" CHECK ("match_players"."xp_earned" >= 0 AND "match_players"."enemies_killed" >= 0 AND "match_players"."spirit_shards" >= 0 AND "match_players"."wood_burned" >= 0 AND "match_players"."rescues" >= 0 AND "match_players"."snowball_hits" >= 0),
	CONSTRAINT "match_players_left_early_no_xp" CHECK (NOT "match_players"."left_early" OR "match_players"."xp_earned" = 0)
);
--> statement-breakpoint
CREATE TABLE "matches" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "matches_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"game_id" uuid NOT NULL,
	"mode" "match_mode" NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone NOT NULL,
	"duration_seconds" integer NOT NULL,
	CONSTRAINT "matches_game_id_unique" UNIQUE("game_id"),
	CONSTRAINT "matches_duration_positive" CHECK ("matches"."duration_seconds" >= 0),
	CONSTRAINT "matches_ended_after_start" CHECK ("matches"."ended_at" >= "matches"."started_at")
);
--> statement-breakpoint
CREATE TABLE "user_badges" (
	"user_id" integer NOT NULL,
	"badge" "badge" NOT NULL,
	"unlocked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"match_id" integer,
	CONSTRAINT "user_badges_user_id_badge_pk" PRIMARY KEY("user_id","badge")
);
--> statement-breakpoint
CREATE TABLE "user_stats" (
	"user_id" integer PRIMARY KEY NOT NULL,
	"xp" integer DEFAULT 0 NOT NULL,
	"matches_played" integer DEFAULT 0 NOT NULL,
	"wins" integer DEFAULT 0 NOT NULL,
	"enemies_killed" integer DEFAULT 0 NOT NULL,
	"spirit_shards" integer DEFAULT 0 NOT NULL,
	"wood_burned" integer DEFAULT 0 NOT NULL,
	"rescues" integer DEFAULT 0 NOT NULL,
	"snowball_hits" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_stats_positive" CHECK ("user_stats"."xp" >= 0 AND "user_stats"."matches_played" >= 0 AND "user_stats"."wins" >= 0 AND "user_stats"."wins" <= "user_stats"."matches_played" AND "user_stats"."enemies_killed" >= 0 AND "user_stats"."spirit_shards" >= 0 AND "user_stats"."wood_burned" >= 0 AND "user_stats"."rescues" >= 0 AND "user_stats"."snowball_hits" >= 0)
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "avatar_path" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_requester_id_users_id_fk" FOREIGN KEY ("requester_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_addressee_id_users_id_fk" FOREIGN KEY ("addressee_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_players" ADD CONSTRAINT "match_players_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_players" ADD CONSTRAINT "match_players_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_stats" ADD CONSTRAINT "user_stats_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "friendships_pair_unique" ON "friendships" USING btree (least("requester_id", "addressee_id"),greatest("requester_id", "addressee_id"));--> statement-breakpoint
CREATE INDEX "friendships_requester_idx" ON "friendships" USING btree ("requester_id");--> statement-breakpoint
CREATE INDEX "friendships_addressee_idx" ON "friendships" USING btree ("addressee_id");--> statement-breakpoint
CREATE INDEX "match_players_user_idx" ON "match_players" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "matches_ended_at_idx" ON "matches" USING btree ("ended_at");--> statement-breakpoint
CREATE INDEX "user_stats_xp_idx" ON "user_stats" USING btree ("xp" DESC NULLS LAST,"user_id");--> statement-breakpoint
CREATE INDEX "user_stats_wins_idx" ON "user_stats" USING btree ("wins" DESC NULLS LAST,"user_id");