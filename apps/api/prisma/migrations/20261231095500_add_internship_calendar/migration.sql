-- CreateEnum
CREATE TYPE "CalendarDayStatusType" AS ENUM ('HOLIDAY', 'LEAVE', 'SICK', 'PERMISSION', 'WFH', 'EXTRA_WORKDAY');

-- CreateTable
CREATE TABLE "internship_periods" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "institution" TEXT,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "workdays" INTEGER[],
    "target_log_count" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "internship_periods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "calendar_day_statuses" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "period_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "status" "CalendarDayStatusType" NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "calendar_day_statuses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "internship_periods_user_id_idx" ON "internship_periods"("user_id");

-- CreateIndex
CREATE INDEX "internship_periods_user_id_is_active_idx" ON "internship_periods"("user_id", "is_active");

-- Menjamin maksimal satu periode aktif per pengguna pada level database.
CREATE UNIQUE INDEX "internship_periods_one_active_per_user_idx" ON "internship_periods"("user_id") WHERE "is_active" = true;

-- CreateIndex
CREATE INDEX "calendar_day_statuses_user_id_date_idx" ON "calendar_day_statuses"("user_id", "date");

-- CreateIndex
CREATE INDEX "calendar_day_statuses_period_id_idx" ON "calendar_day_statuses"("period_id");

-- CreateIndex
CREATE UNIQUE INDEX "calendar_day_statuses_user_id_date_key" ON "calendar_day_statuses"("user_id", "date");

-- AddForeignKey
ALTER TABLE "internship_periods" ADD CONSTRAINT "internship_periods_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calendar_day_statuses" ADD CONSTRAINT "calendar_day_statuses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calendar_day_statuses" ADD CONSTRAINT "calendar_day_statuses_period_id_fkey" FOREIGN KEY ("period_id") REFERENCES "internship_periods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Aktifkan Row Level Security (RLS) pada tabel baru, sama seperti migrasi enable_rls & add_tags.
ALTER TABLE "internship_periods" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "calendar_day_statuses" ENABLE ROW LEVEL SECURITY;
