ALTER TABLE "claims" ADD COLUMN "lost_report_id" UUID;

CREATE INDEX "claims_lost_report_id_idx" ON "claims"("lost_report_id");

ALTER TABLE "claims" ADD CONSTRAINT "claims_lost_report_id_fkey"
    FOREIGN KEY ("lost_report_id") REFERENCES "lost_reports"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
