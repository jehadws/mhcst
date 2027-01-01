<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_subject_materials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('subject_id')->constrained('cms_subjects')->cascadeOnDelete();
            $table->foreignId('term_id')->nullable()->constrained('cms_terms')->nullOnDelete();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->enum('type', ['file', 'link'])->default('file');
            $table->string('file_path')->nullable();
            $table->string('file_name')->nullable();
            $table->unsignedBigInteger('file_size')->nullable();
            $table->string('mime_type', 120)->nullable();
            $table->string('external_url', 2048)->nullable();
            $table->boolean('is_published')->default(true);
            $table->timestamps();

            $table->index(['subject_id', 'is_published']);
        });

        Schema::create('cms_subject_announcements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('subject_id')->constrained('cms_subjects')->cascadeOnDelete();
            $table->foreignId('term_id')->nullable()->constrained('cms_terms')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title');
            $table->text('body');
            $table->enum('priority', ['normal', 'important'])->default('normal');
            $table->boolean('pinned')->default(false);
            $table->timestamps();

            $table->index(['subject_id', 'pinned', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_subject_announcements');
        Schema::dropIfExists('cms_subject_materials');
    }
};
