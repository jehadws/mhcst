<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
 * PART 2 — Admission file (ملف الطالب) and transfer equivalency.
 *
 * The brochure's document list is DATA, not code:
 *   cms_document_types       what the college requires (seeded from the brochure)
 *   cms_application_documents what each applicant actually handed in / is missing
 *   cms_transfer_credits     equivalency of courses for transferred students
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_document_types', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name');
            $table->enum('applies_to', ['all', 'local', 'international', 'transfer'])->default('all');
            $table->boolean('is_required')->default(true);
            $table->boolean('must_be_original')->default(false);   // أصل الشهادة معتمدة أصولاً
            $table->unsignedTinyInteger('copies_required')->default(1);
            $table->boolean('requires_expiry')->default(false);    // passport, study residence
            $table->string('notes')->nullable();                   // e.g. photo size 4x6 cm
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('cms_application_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('application_id')->constrained('cms_applications')->cascadeOnDelete();
            $table->foreignId('document_type_id')->constrained('cms_document_types')->restrictOnDelete();
            $table->foreignId('student_id')->nullable()->constrained('cms_students')->nullOnDelete(); // set once accepted
            $table->enum('status', ['pending', 'received', 'verified', 'rejected', 'expired'])->default('pending');
            $table->unsignedTinyInteger('copies_received')->default(0);
            $table->boolean('original_received')->default(false);
            $table->string('file_path')->nullable();               // scanned copy, if uploaded
            $table->date('issued_at')->nullable();
            $table->date('expires_at')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->string('notes')->nullable();
            $table->timestamps();

            $table->unique(['application_id', 'document_type_id'], 'cms_application_documents_unique');
            $table->index(['status', 'expires_at'], 'cms_application_documents_expiry_idx');
        });

        Schema::create('cms_transfer_credits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('cms_students')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('cms_subjects')->cascadeOnDelete();  // subject credited here
            $table->string('source_institution');
            $table->string('source_course_name');
            $table->unsignedTinyInteger('source_credits')->nullable();
            $table->string('source_grade', 20)->nullable();
            $table->unsignedTinyInteger('credits_awarded')->default(0);
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('notes')->nullable();
            $table->timestamps();

            $table->unique(['student_id', 'subject_id'], 'cms_transfer_credits_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_transfer_credits');
        Schema::dropIfExists('cms_application_documents');
        Schema::dropIfExists('cms_document_types');
    }
};
