<?php

namespace App\Http\Controllers;

use App\Models\CmsDocumentRequest;
use App\Models\CmsStudent;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class DocumentRequestController extends Controller
{
    public function index(Request $request): Response
    {
        $student = CmsStudent::with('level.department')
            ->where('user_id', $request->user()->id)
            ->first();

        $requests = $student === null
            ? []
            : CmsDocumentRequest::query()
                ->where('student_id', $student->id)
                ->latest()
                ->get(['id', 'type', 'notes', 'status', 'admin_notes', 'ready_at', 'created_at']);

        return Inertia::render('dashboard/student/document-requests', [
            'student' => $student === null ? null : [
                'id' => $student->id,
                'name' => $student->name,
                'student_no' => $student->student_no,
                'status' => $student->status,
                'department' => $student->level?->department?->name,
                'level' => $student->level === null ? null : [
                    'year' => (int) $student->level->year,
                    'section' => $student->level->section,
                ],
            ],
            'requests' => $requests,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $student = CmsStudent::where('user_id', $request->user()->id)->firstOrFail();

        $data = $request->validate([
            'type' => [
                'required',
                Rule::in(['enrollment_letter', 'official_transcript', 'good_standing', 'graduation_certificate', 'other']),
            ],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        CmsDocumentRequest::create([
            'student_id' => $student->id,
            'type' => $data['type'],
            'notes' => $data['notes'] ?? null,
            'status' => 'pending',
        ]);

        return redirect()->back()->with('success', 'تم إرسال طلب المستند بنجاح. — Document request submitted.');
    }
}
