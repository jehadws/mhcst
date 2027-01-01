<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\CmsStudent;
use App\Models\SiteSetting;
use App\Support\SiteLogo;
use Illuminate\Http\Request;

class MyIdCardController extends Controller
{
    public function __invoke(Request $request)
    {
        $user = $request->user();

        if ($user && ! $user->hasRole(UserRole::Student->value)) {
            abort(403, 'This page is only available to student accounts.');
        }

        $student = CmsStudent::with(['level.department', 'program:id,name,name_en,degree_title,degree_title_en'])
            ->where('user_id', $user?->id)
            ->first();

        if (! $student) {
            abort(404, 'No academic student profile is linked to your account.');
        }

        return view('cms.id-card', [
            'student' => $student,
            'logoUrl' => SiteLogo::url(SiteSetting::get('site_logo')),
            'instituteNameAr' => SiteSetting::get('site_name_ar', 'كلية المعايير الحديثة للعلوم والتقنية'),
            'instituteNameEn' => SiteSetting::get('site_name', 'Almaayir Alhaditha College for Science and Technology'),
        ]);
    }
}
