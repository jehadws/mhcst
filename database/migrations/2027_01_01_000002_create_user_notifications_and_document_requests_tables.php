<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('type', 60);
            $table->string('title');
            $table->text('body')->nullable();
            $table->string('url')->nullable();
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'read_at', 'created_at']);
        });

        Schema::create('cms_document_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('cms_students')->cascadeOnDelete();
            $table->enum('type', [
                'enrollment_letter',
                'official_transcript',
                'good_standing',
                'graduation_certificate',
                'other',
            ]);
            $table->text('notes')->nullable();
            $table->enum('status', [
                'pending',
                'processing',
                'ready',
                'collected',
                'rejected',
            ])->default('pending');
            $table->text('admin_notes')->nullable();
            $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('ready_at')->nullable();
            $table->timestamps();

            $table->index(['student_id', 'status']);
            $table->index(['status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_document_requests');
        Schema::dropIfExists('user_notifications');
    }
};
