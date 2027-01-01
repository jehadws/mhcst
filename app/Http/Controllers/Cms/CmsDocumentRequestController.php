<?php

namespace App\Http\Controllers\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsDocumentRequest;
use App\Services\InAppNotifier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CmsDocumentRequestController extends Controller
{
    public function __construct(private InAppNotifier $notifier) {}

    public function index(Request $request): Response
    {
        $status = $request->string('status')->toString();

        $query = CmsDocumentRequest::query()
            ->with(['student:id,user_id,student_no,name,email,level_id', 'student.level.department:id,name', 'handler:id,name'])
            ->when($status !== '' && $status !== 'all', fn ($q) => $q->where('status', $status))
            ->latest();

        $counts = CmsDocumentRequest::query()
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status')
            ->all();

        return Inertia::render('cms/document-requests/index', [
            'requests' => $query->paginate(20)->withQueryString(),
            'counts' => $counts,
            'filters' => [
                'status' => $status !== '' ? $status : 'all',
            ],
        ]);
    }

    public function updateStatus(Request $request, CmsDocumentRequest $documentRequest): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['pending', 'processing', 'ready', 'collected', 'rejected'])],
            'admin_notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $documentRequest->update([
            'status' => $data['status'],
            'admin_notes' => $data['admin_notes'] ?? $documentRequest->admin_notes,
            'handled_by' => $request->user()->id,
            'ready_at' => $data['status'] === 'ready' ? now() : $documentRequest->ready_at,
        ]);

        $documentRequest->loadMissing('student:id,user_id');

        $statusLabels = [
            'processing' => 'قيد التجهيز',
            'ready' => 'جاهز للاستلام',
            'collected' => 'تم التسليم',
            'rejected' => 'مرفوض',
            'pending' => 'قيد الانتظار',
        ];

        $this->notifier->notifyUser(
            $documentRequest->student?->user_id,
            'document_request',
            'تحديث حالة طلب مستند رسمي',
            "أصبحت حالة طلبك: {$statusLabels[$data['status']]}".($data['admin_notes'] ? " — {$data['admin_notes']}" : ''),
            '/dashboard/document-requests'
        );

        return redirect()->back()->with('success', 'تم تحديث حالة الطلب بنجاح. — Document request updated.');
    }
}
