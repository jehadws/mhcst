<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_subject_prerequisites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('subject_id')->constrained('cms_subjects')->cascadeOnDelete();
            $table->foreignId('prerequisite_subject_id')->constrained('cms_subjects')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['subject_id', 'prerequisite_subject_id'], 'cms_subject_prereq_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_subject_prerequisites');
    }
};
