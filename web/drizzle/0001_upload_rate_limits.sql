CREATE TABLE "upload_rate_limits" (
	"ip_hash" text PRIMARY KEY NOT NULL,
	"hour_window" timestamp with time zone NOT NULL,
	"hour_count" integer DEFAULT 0 NOT NULL,
	"day_window" date NOT NULL,
	"day_count" integer DEFAULT 0 NOT NULL
);