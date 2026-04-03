-- CreateTable
CREATE TABLE "role" (
    "oid" TEXT NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "menu_access" JSONB,
    "status" VARCHAR(50) NOT NULL DEFAULT 'Active',

    CONSTRAINT "role_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "login" (
    "oid" TEXT NOT NULL,
    "user_id" VARCHAR(128) NOT NULL,
    "password" VARCHAR(256) NOT NULL,
    "status" VARCHAR(50) NOT NULL DEFAULT 'active',
    "role_oid" TEXT NOT NULL,
    "created_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" VARCHAR(128),
    "edited_on" TIMESTAMP(3),
    "edited_by" VARCHAR(128),

    CONSTRAINT "login_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "registration" (
    "oid" TEXT NOT NULL,
    "login_oid" TEXT NOT NULL,
    "name" VARCHAR(256) NOT NULL,
    "email" VARCHAR(256) NOT NULL,
    "mobile_number" VARCHAR(50),
    "designation" VARCHAR(128),
    "office_oid" TEXT,
    "applicant_type" VARCHAR(50),
    "bin" VARCHAR(128),
    "ident_no" VARCHAR(128),
    "photo_path" VARCHAR(512),
    "status" VARCHAR(50) NOT NULL DEFAULT 'active',
    "created_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" VARCHAR(128),
    "edited_on" TIMESTAMP(3),
    "edited_by" VARCHAR(128),

    CONSTRAINT "registration_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "login_log" (
    "oid" TEXT NOT NULL,
    "login_oid" TEXT NOT NULL,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "status" VARCHAR(50) NOT NULL,
    "signin_time" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "signout_time" TIMESTAMP(3),

    CONSTRAINT "login_log_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "otp" (
    "oid" TEXT NOT NULL,
    "login_oid" TEXT,
    "email" VARCHAR(256) NOT NULL,
    "code" VARCHAR(10) NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "status" VARCHAR(50) NOT NULL DEFAULT 'active',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otp_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "office" (
    "oid" TEXT NOT NULL,
    "name" VARCHAR(256) NOT NULL,
    "code" VARCHAR(50),
    "type" VARCHAR(50),
    "email_address" VARCHAR(256),
    "parent_oid" TEXT,
    "status" VARCHAR(50) NOT NULL DEFAULT 'Active',
    "created_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" VARCHAR(128),

    CONSTRAINT "office_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "calendar_year" (
    "oid" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "weekend_days" JSONB NOT NULL,
    "holidays" JSONB NOT NULL DEFAULT '[]',
    "created_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" VARCHAR(128),

    CONSTRAINT "calendar_year_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "calendar" (
    "oid" TEXT NOT NULL,
    "calendar_year_oid" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "is_holiday" BOOLEAN NOT NULL DEFAULT false,
    "holiday_name" VARCHAR(256),
    "is_weekend" BOOLEAN NOT NULL DEFAULT false,
    "is_working_day" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "calendar_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "application" (
    "oid" TEXT NOT NULL,
    "reference_no" VARCHAR(128),
    "category" VARCHAR(128) DEFAULT 'General',
    "applicant_type" VARCHAR(50),
    "firm_company_person_address" TEXT,
    "contact_person_name" VARCHAR(128),
    "designation" VARCHAR(128),
    "mobile" VARCHAR(50),
    "telephone" VARCHAR(50),
    "fax_no" VARCHAR(50),
    "bin" VARCHAR(128),
    "ident_no" VARCHAR(128),
    "company_name" VARCHAR(256),
    "product_name" VARCHAR(256),
    "product_brand_model_no" VARCHAR(128),
    "product_country_of_origin" VARCHAR(128),
    "product_art_part_no" VARCHAR(128),
    "product_manufacturer" VARCHAR(256),
    "product_usage" TEXT,
    "product_form" TEXT,
    "product_composition" TEXT,
    "product_technical_characteristics" TEXT,
    "product_packaging_details" TEXT,
    "hs_code" VARCHAR(128),
    "hs_code_proposed_by_applicant" VARCHAR(128),
    "customs_station" VARCHAR(256),
    "import_export" VARCHAR(50),
    "documents" JSONB DEFAULT '[]',
    "additional_documents" JSONB DEFAULT '[]',
    "review_documents" JSONB DEFAULT '[]',
    "status" VARCHAR(128) NOT NULL DEFAULT 'Draft',
    "submitted_on" TIMESTAMP(3),
    "submitted_by" VARCHAR(128),
    "add_doc_required_on" TIMESTAMP(3),
    "add_doc_required_by" VARCHAR(128),
    "add_doc_remarks" TEXT,
    "re_submitted_on" TIMESTAMP(3),
    "accepted_on" TIMESTAMP(3),
    "accepted_by" VARCHAR(128),
    "primary_review_last_date" TIMESTAMP(3),
    "ards_unit_decision_last_date" TIMESTAMP(3),
    "sent_for_approval_on" TIMESTAMP(3),
    "sent_for_approval_by" VARCHAR(128),
    "addl_doc_required_on" TIMESTAMP(3),
    "addl_doc_required_by" VARCHAR(128),
    "addl_doc_remarks" TEXT,
    "addl_doc_submitted_on" TIMESTAMP(3),
    "hearing_required_on" TIMESTAMP(3),
    "hearing_required_by" VARCHAR(128),
    "hearing_completed_on" TIMESTAMP(3),
    "hearing_completed_by" VARCHAR(128),
    "approved_on" TIMESTAMP(3),
    "approved_by" VARCHAR(128),
    "ruling_no" VARCHAR(128),
    "ruling_issued_on" TIMESTAMP(3),
    "ruling_decision_notified_on" TIMESTAMP(3),
    "ruling_decision_informed_last_date" TIMESTAMP(3),
    "review_submission_last_date" TIMESTAMP(3),
    "adv_ruling_expired_date" TIMESTAMP(3),
    "rejected_on" TIMESTAMP(3),
    "rejected_by" VARCHAR(128),
    "rejection_cause" JSONB,
    "review_submitted_on" TIMESTAMP(3),
    "review_cause" JSONB,
    "review_doc_required_on" TIMESTAMP(3),
    "review_doc_required_by" VARCHAR(128),
    "review_doc_remarks" JSONB,
    "review_doc_submitted_on" TIMESTAMP(3),
    "review_decision_on" TIMESTAMP(3),
    "review_decision_by" VARCHAR(128),
    "review_rejection_cause" JSONB,
    "appli_withdraw_on" TIMESTAMP(3),
    "appli_withdrawal_reason" JSONB,
    "login_oid" TEXT,
    "registration_oid" TEXT,
    "office_oid" TEXT,
    "created_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" VARCHAR(128),
    "edited_on" TIMESTAMP(3),
    "edited_by" VARCHAR(128),

    CONSTRAINT "application_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "application_history" (
    "oid" TEXT NOT NULL,
    "application_oid" TEXT NOT NULL,
    "previous_data" JSONB NOT NULL,
    "changed_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "changed_by" VARCHAR(128),
    "change_type" VARCHAR(128),

    CONSTRAINT "application_history_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "hearing" (
    "oid" TEXT NOT NULL,
    "application_oid" TEXT NOT NULL,
    "scheduled_date" TIMESTAMP(3),
    "venue" VARCHAR(256),
    "note" TEXT,
    "email_recipients" JSONB,
    "email_subject" VARCHAR(256),
    "email_body" TEXT,
    "status" VARCHAR(50) NOT NULL DEFAULT 'Active',
    "created_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" VARCHAR(128),
    "edited_on" TIMESTAMP(3),
    "edited_by" VARCHAR(128),

    CONSTRAINT "hearing_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "ruling" (
    "oid" TEXT NOT NULL,
    "application_oid" TEXT NOT NULL,
    "ruling_no" VARCHAR(128) NOT NULL,
    "decision_text" TEXT,
    "hs_code" VARCHAR(128),
    "conditions" TEXT,
    "decision_date" TIMESTAMP(3),
    "issued_by" VARCHAR(128),
    "documents" JSONB DEFAULT '[]',
    "status" VARCHAR(50) NOT NULL DEFAULT 'active',
    "created_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" VARCHAR(128),
    "edited_on" TIMESTAMP(3),
    "edited_by" VARCHAR(128),

    CONSTRAINT "ruling_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "notification" (
    "oid" TEXT NOT NULL,
    "login_oid" TEXT NOT NULL,
    "title" VARCHAR(256) NOT NULL,
    "message" TEXT NOT NULL,
    "reference_id" VARCHAR(128),
    "reference_name" VARCHAR(128),
    "is_marked" VARCHAR(10) NOT NULL DEFAULT 'No',
    "marked_on" TIMESTAMP(3),
    "created_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "message_template" (
    "oid" TEXT NOT NULL,
    "key" VARCHAR(128) NOT NULL,
    "subject" VARCHAR(256) NOT NULL,
    "body_html" TEXT NOT NULL,
    "type" VARCHAR(50) NOT NULL DEFAULT 'email',
    "status" VARCHAR(50) NOT NULL DEFAULT 'active',
    "created_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" VARCHAR(128),
    "edited_on" TIMESTAMP(3),
    "edited_by" VARCHAR(128),

    CONSTRAINT "message_template_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "meta_property" (
    "oid" TEXT NOT NULL,
    "key" VARCHAR(128) NOT NULL,
    "value" JSONB NOT NULL,
    "description" VARCHAR(256),
    "created_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "edited_on" TIMESTAMP(3),

    CONSTRAINT "meta_property_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "email_log" (
    "oid" TEXT NOT NULL,
    "to_address" VARCHAR(512) NOT NULL,
    "subject" VARCHAR(256) NOT NULL,
    "status" VARCHAR(50) NOT NULL,
    "error" TEXT,
    "reference_id" VARCHAR(128),
    "sent_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_log_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "activity_log" (
    "oid" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "reference_id" VARCHAR(128) NOT NULL,
    "reference_name" VARCHAR(128) NOT NULL,
    "created_on" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" VARCHAR(128),

    CONSTRAINT "activity_log_pkey" PRIMARY KEY ("oid")
);

-- CreateTable
CREATE TABLE "file_sequence" (
    "oid" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "sequence" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "file_sequence_pkey" PRIMARY KEY ("oid")
);

-- CreateIndex
CREATE UNIQUE INDEX "role_code_key" ON "role"("code");

-- CreateIndex
CREATE UNIQUE INDEX "login_user_id_key" ON "login"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "registration_login_oid_key" ON "registration"("login_oid");

-- CreateIndex
CREATE UNIQUE INDEX "office_code_key" ON "office"("code");

-- CreateIndex
CREATE UNIQUE INDEX "calendar_year_year_key" ON "calendar_year"("year");

-- CreateIndex
CREATE UNIQUE INDEX "calendar_calendar_year_oid_date_key" ON "calendar"("calendar_year_oid", "date");

-- CreateIndex
CREATE UNIQUE INDEX "application_reference_no_key" ON "application"("reference_no");

-- CreateIndex
CREATE UNIQUE INDEX "ruling_application_oid_key" ON "ruling"("application_oid");

-- CreateIndex
CREATE UNIQUE INDEX "ruling_ruling_no_key" ON "ruling"("ruling_no");

-- CreateIndex
CREATE UNIQUE INDEX "message_template_key_key" ON "message_template"("key");

-- CreateIndex
CREATE UNIQUE INDEX "meta_property_key_key" ON "meta_property"("key");

-- CreateIndex
CREATE UNIQUE INDEX "file_sequence_year_key" ON "file_sequence"("year");

-- AddForeignKey
ALTER TABLE "login" ADD CONSTRAINT "login_role_oid_fkey" FOREIGN KEY ("role_oid") REFERENCES "role"("oid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registration" ADD CONSTRAINT "registration_login_oid_fkey" FOREIGN KEY ("login_oid") REFERENCES "login"("oid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registration" ADD CONSTRAINT "registration_office_oid_fkey" FOREIGN KEY ("office_oid") REFERENCES "office"("oid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "login_log" ADD CONSTRAINT "login_log_login_oid_fkey" FOREIGN KEY ("login_oid") REFERENCES "login"("oid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "otp" ADD CONSTRAINT "otp_login_oid_fkey" FOREIGN KEY ("login_oid") REFERENCES "login"("oid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "office" ADD CONSTRAINT "office_parent_oid_fkey" FOREIGN KEY ("parent_oid") REFERENCES "office"("oid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calendar" ADD CONSTRAINT "calendar_calendar_year_oid_fkey" FOREIGN KEY ("calendar_year_oid") REFERENCES "calendar_year"("oid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application" ADD CONSTRAINT "application_office_oid_fkey" FOREIGN KEY ("office_oid") REFERENCES "office"("oid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_history" ADD CONSTRAINT "application_history_application_oid_fkey" FOREIGN KEY ("application_oid") REFERENCES "application"("oid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hearing" ADD CONSTRAINT "hearing_application_oid_fkey" FOREIGN KEY ("application_oid") REFERENCES "application"("oid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ruling" ADD CONSTRAINT "ruling_application_oid_fkey" FOREIGN KEY ("application_oid") REFERENCES "application"("oid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification" ADD CONSTRAINT "notification_login_oid_fkey" FOREIGN KEY ("login_oid") REFERENCES "login"("oid") ON DELETE RESTRICT ON UPDATE CASCADE;
