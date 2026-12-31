-- CreateEnum
CREATE TYPE "ScheduleEventStatus" AS ENUM ('SCHEDULED', 'DONE', 'CANCELLED');

-- CreateTable
CREATE TABLE "schedule_events" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "location" TEXT,
    "start_at" TIMESTAMPTZ(3) NOT NULL,
    "end_at" TIMESTAMPTZ(3) NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Jakarta',
    "all_day" BOOLEAN NOT NULL DEFAULT false,
    "status" "ScheduleEventStatus" NOT NULL DEFAULT 'SCHEDULED',
    "reminder_minutes" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "schedule_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schedule_event_tags" (
    "schedule_event_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,

    CONSTRAINT "schedule_event_tags_pkey" PRIMARY KEY ("schedule_event_id","tag_id")
);

-- CreateIndex
CREATE INDEX "schedule_events_user_id_start_at_idx" ON "schedule_events"("user_id", "start_at");

-- CreateIndex
CREATE INDEX "schedule_events_user_id_end_at_idx" ON "schedule_events"("user_id", "end_at");

-- CreateIndex
CREATE INDEX "schedule_event_tags_tag_id_idx" ON "schedule_event_tags"("tag_id");

-- AddForeignKey
ALTER TABLE "schedule_events" ADD CONSTRAINT "schedule_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_event_tags" ADD CONSTRAINT "schedule_event_tags_schedule_event_id_fkey" FOREIGN KEY ("schedule_event_id") REFERENCES "schedule_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_event_tags" ADD CONSTRAINT "schedule_event_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Aktifkan Row Level Security (RLS) pada kedua tabel baru, mengikuti pola migrasi Kalender Magang.
ALTER TABLE "schedule_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "schedule_event_tags" ENABLE ROW LEVEL SECURITY;