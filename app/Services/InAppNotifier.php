<?php

namespace App\Services;

use App\Models\CmsEnrollment;
use App\Models\UserNotification;
use Illuminate\Support\Facades\Schema;

class InAppNotifier
{
    public function notifyUser(?int $userId, string $type, string $title, ?string $body = null, ?string $url = null): void
    {
        if (! $userId || ! Schema::hasTable('user_notifications')) {
            return;
        }

        UserNotification::create([
            'user_id' => $userId,
            'type' => $type,
            'title' => $title,
            'body' => $body,
            'url' => $url,
        ]);
    }

    public function notifySubjectStudents(int $subjectId, string $type, string $title, ?string $body = null, ?string $url = null): void
    {
        if (! Schema::hasTable('user_notifications')) {
            return;
        }

        $userIds = CmsEnrollment::query()
            ->where('cms_enrollments.subject_id', $subjectId)
            ->where('cms_enrollments.status', 'active')
            ->join('cms_students', 'cms_students.id', '=', 'cms_enrollments.student_id')
            ->whereNull('cms_students.deleted_at')
            ->whereNotNull('cms_students.user_id')
            ->distinct()
            ->pluck('cms_students.user_id')
            ->all();

        if ($userIds === []) {
            return;
        }

        $now = now();
        $rows = array_map(fn ($userId) => [
            'user_id' => (int) $userId,
            'type' => $type,
            'title' => $title,
            'body' => $body,
            'url' => $url,
            'created_at' => $now,
            'updated_at' => $now,
        ], $userIds);

        UserNotification::insert($rows);
    }
}
