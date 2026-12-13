<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\CvController;
use App\Http\Controllers\Api\PortfolioController;
use App\Http\Controllers\Api\MerchantVerificationController;
use App\Http\Controllers\Api\MerchantProfileController;
use App\Http\Controllers\Api\AdminReferenceDataController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\ReferenceDataController;
use App\Http\Controllers\Api\JobController;
use App\Http\Controllers\Api\MerchantScheduleController;
use App\Http\Controllers\Api\StudentApplicationController;
use App\Http\Controllers\Api\ApplicationFeedbackController;
use App\Http\Controllers\Api\WorkplaceSurveyController;
use App\Http\Controllers\Api\StudentVerificationController;
use App\Http\Controllers\Api\AdminVerificationController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\HelpFaqController;
use App\Http\Controllers\Api\MessageController;
use App\Http\Controllers\Api\UserBlockController;
use App\Http\Controllers\Api\QuickReplyTemplateController;
use App\Http\Controllers\Api\ActivityLogController;
use App\Http\Controllers\Api\AuditExportController;
use App\Http\Controllers\Api\EducationMaterialController;
use App\Http\Controllers\Api\CommunityController;
use App\Http\Controllers\Api\CommunityPostController;
use App\Http\Controllers\Api\BadgeController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\WorkLogbookController;
use App\Http\Controllers\Api\TalentSearchController;
use App\Http\Controllers\Api\CandidateShortlistController;
use App\Http\Controllers\Api\WorkPerformanceController;
use App\Http\Controllers\Api\ServiceMarketplaceController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes - ParuhKita TUB-3
|--------------------------------------------------------------------------
*/

// ============================================================
//  AUTH (publik, tanpa token)
// ============================================================
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login',    [AuthController::class, 'login']);
    Route::post('/logout',   [AuthController::class, 'logout'])->middleware('auth:sanctum');
    Route::get('/me',        [AuthController::class, 'me'])->middleware(['auth:sanctum', 'account.active']);
});

// ============================================================
//  ROUTES PUBLIK (semua aktor bisa lihat tanpa login)
// ============================================================
Route::prefix('v1')->group(function () {
    // Lihat profil user lain
    Route::get('/profile/{userId}',            [ProfileController::class, 'showPublic']);
    // Lihat portofolio user lain
    Route::get('/portfolio/user/{userId}',     [PortfolioController::class, 'showPublic']);
    Route::get('/companies/{merchantProfileId}', [MerchantProfileController::class, 'showPublic']);
});

// ============================================================
//  ROUTES PRIVATE (harus login dengan Sanctum token)
// ============================================================
Route::prefix('v1')->middleware(['auth:sanctum', 'account.active', 'role'])->group(function () {

    Route::get('/blocks/search', [UserBlockController::class, 'search']);
    Route::get('/blocks', [UserBlockController::class, 'index']);
    Route::post('/blocks', [UserBlockController::class, 'store']);
    Route::delete('/blocks/{blockedUser}', [UserBlockController::class, 'destroy']);

    Route::get('/messages', [MessageController::class, 'index']);
    Route::get('/messages/{conversation}', [MessageController::class, 'show']);
    Route::post('/messages/{conversation}/messages', [MessageController::class, 'send']);
    Route::patch('/messages/{conversation}/archive', [MessageController::class, 'updateArchive']);
    Route::patch('/messages/{conversation}/unread', [MessageController::class, 'markUnread']);
    Route::patch('/messages/{conversation}/read', [MessageController::class, 'markRead']);
    Route::delete('/messages/{conversation}', [MessageController::class, 'destroy']);
    Route::get('/messages/{conversation}/attachments/{message}', [MessageController::class, 'downloadAttachment'])
        ->name('messages.attachment');

    // --- TEMPLAT BALASAN CEPAT MERCHANT ---
    Route::get('/merchant/quick-reply-templates', [QuickReplyTemplateController::class, 'index']);
    Route::get('/merchant/quick-reply-templates/active', [QuickReplyTemplateController::class, 'active']);
    Route::post('/merchant/quick-reply-templates', [QuickReplyTemplateController::class, 'store']);
    Route::put('/merchant/quick-reply-templates/{quickReplyTemplate}', [QuickReplyTemplateController::class, 'update']);
    Route::delete('/merchant/quick-reply-templates/{quickReplyTemplate}', [QuickReplyTemplateController::class, 'destroy']);

    // --- PENCARIAN KANDIDAT & DAFTAR SHORTLIST (TUB-175) ---
    Route::get('/merchant/talent-search', [TalentSearchController::class, 'index']);
    Route::get('/merchant/talent-search/{student}', [TalentSearchController::class, 'show']);
    Route::get('/merchant/shortlists', [CandidateShortlistController::class, 'index']);
    Route::post('/merchant/shortlists', [CandidateShortlistController::class, 'store']);
    Route::get('/merchant/shortlists/{shortlist}', [CandidateShortlistController::class, 'show']);
    Route::put('/merchant/shortlists/{shortlist}', [CandidateShortlistController::class, 'update']);
    Route::delete('/merchant/shortlists/{shortlist}', [CandidateShortlistController::class, 'destroy']);
    Route::post('/merchant/shortlists/{shortlist}/items', [CandidateShortlistController::class, 'storeItem']);
    Route::put('/merchant/shortlists/{shortlist}/items/{item}', [CandidateShortlistController::class, 'updateItem']);
    Route::delete('/merchant/shortlists/{shortlist}/items/{item}', [CandidateShortlistController::class, 'destroyItem']);

    // --- RATING & CATATAN KINERJA MAHASISWA (TUB-176) ---
    Route::get('/merchant/work-history', [WorkPerformanceController::class, 'index']);
    Route::post('/merchant/work-history/{jobApplication}/complete', [WorkPerformanceController::class, 'complete']);
    Route::post('/merchant/work-history/{jobApplication}/evaluation', [WorkPerformanceController::class, 'storeEvaluation']);
    Route::put('/merchant/performance-evaluations/{performanceEvaluation}', [WorkPerformanceController::class, 'updateEvaluation']);
    Route::delete('/merchant/performance-evaluations/{performanceEvaluation}', [WorkPerformanceController::class, 'destroyEvaluation']);
    Route::get('/student/performance-history', [WorkPerformanceController::class, 'studentHistory']);

    Route::get('/reference/job-categories', [ReferenceDataController::class, 'jobCategories']);
    Route::get('/admin/users', [AdminUserController::class, 'index']);
    Route::get('/admin/users/{user}', [AdminUserController::class, 'show']);
    Route::patch('/admin/users/{user}', [AdminUserController::class, 'update']);
    Route::get('/student/workplace-surveys/companies', [WorkplaceSurveyController::class, 'companies']);
    Route::get('/student/workplace-survey-reviews', [WorkplaceSurveyController::class, 'studentSummaries']);
    Route::post('/student/workplace-surveys', [WorkplaceSurveyController::class, 'store']);
    Route::get('/student/notifications', [JobController::class, 'studentNotifications']);
    Route::get('/student/notifications/inbox', [NotificationController::class, 'index']);
    Route::patch('/student/notifications/inbox/read-all', [NotificationController::class, 'markAllRead']);
    Route::patch('/student/notifications/inbox/{notification}/read', [NotificationController::class, 'markRead']);
    Route::get('/merchant/notifications/inbox', [NotificationController::class, 'index']);
    Route::patch('/merchant/notifications/inbox/{notification}/read', [NotificationController::class, 'markRead']);

    // --- MARKETPLACE JASA MAHASISWA (PBI 21 & 28) ---
    Route::get('/merchant/service-offers', [ServiceMarketplaceController::class, 'merchantOffers']);
    Route::get('/merchant/service-offers/{serviceOffer}', [ServiceMarketplaceController::class, 'merchantOfferDetail']);
    Route::get('/student/service-offers', [ServiceMarketplaceController::class, 'studentOffers']);
    Route::get('/student/service-offers/{serviceOffer}', [ServiceMarketplaceController::class, 'studentOfferDetail']);
    Route::post('/student/service-offers', [ServiceMarketplaceController::class, 'storeOffer']);
    Route::put('/student/service-offers/{serviceOffer}', [ServiceMarketplaceController::class, 'updateOffer']);
    Route::delete('/student/service-offers/{serviceOffer}', [ServiceMarketplaceController::class, 'disableOffer']);
    Route::patch('/student/service-offers/{serviceOffer}/activate', [ServiceMarketplaceController::class, 'activateOffer']);
    Route::delete('/student/service-offers/{serviceOffer}/permanent', [ServiceMarketplaceController::class, 'deleteOffer']);

    Route::get('/merchant/service-orders', [ServiceMarketplaceController::class, 'merchantOrders']);
    Route::post('/merchant/service-orders', [ServiceMarketplaceController::class, 'storeOrder']);
    Route::get('/merchant/service-orders/{serviceOrder}', [ServiceMarketplaceController::class, 'merchantOrderDetail']);
    Route::put('/merchant/service-orders/{serviceOrder}', [ServiceMarketplaceController::class, 'updateOrder']);
    Route::delete('/merchant/service-orders/{serviceOrder}', [ServiceMarketplaceController::class, 'cancelOrder']);
    Route::get('/student/service-orders', [ServiceMarketplaceController::class, 'studentOrders']);
    Route::get('/student/service-orders/{serviceOrder}', [ServiceMarketplaceController::class, 'studentOrderDetail']);
    Route::patch('/student/service-orders/{serviceOrder}/status', [ServiceMarketplaceController::class, 'updateOrderStatus']);
    Route::get('/service-orders/{serviceOrder}/workspace', [ServiceMarketplaceController::class, 'workspace']);
    Route::post('/service-orders/{serviceOrder}/messages', [ServiceMarketplaceController::class, 'sendWorkspaceMessage']);
    Route::post('/student/service-orders/{serviceOrder}/deliveries', [ServiceMarketplaceController::class, 'submitDelivery']);
    Route::post('/merchant/service-orders/{serviceOrder}/deliveries/{delivery}/revision', [ServiceMarketplaceController::class, 'requestRevision']);
    Route::post('/merchant/service-orders/{serviceOrder}/deliveries/{delivery}/approve', [ServiceMarketplaceController::class, 'approveDelivery']);
    Route::get('/service/wallet', [ServiceMarketplaceController::class, 'wallet']);
    Route::post('/service/wallet/topup', [ServiceMarketplaceController::class, 'topUpWallet']);
    Route::post('/service/wallet/topup/{topUp}/confirm', [ServiceMarketplaceController::class, 'confirmWalletTopUp']);
    Route::post('/service/wallet/withdraw', [ServiceMarketplaceController::class, 'withdrawWallet']);
    Route::get('/service/bank-account', [ServiceMarketplaceController::class, 'bankAccount']);
    Route::put('/service/bank-account', [ServiceMarketplaceController::class, 'saveBankAccount']);
    Route::get('/job-posts/{jobPost}/merchant-reviews', [WorkplaceSurveyController::class, 'jobReviews']);
    Route::get('/merchants/{merchantProfile}/surveys', [WorkplaceSurveyController::class, 'merchantIndex']);
    Route::get('/jobs', [JobController::class, 'index']);
    Route::get('/jobs/{jobPost}', [JobController::class, 'show']);
    Route::post('/jobs/{jobPost}/applications', [JobController::class, 'apply']);
    Route::get('/student/applications', [JobController::class, 'studentApplications']);
    Route::get('/student/applications/{jobApplication}', [StudentApplicationController::class, 'show']);
    Route::get('/student/applications/{jobApplication}/feedback-report', [StudentApplicationController::class, 'feedbackReport']);
    Route::get('/student/applications/{jobApplication}/documents/{documentId}', [JobController::class, 'downloadApplicationDocument']);
    Route::get('/merchant/jobs', [JobController::class, 'merchantIndex']);
    Route::post('/merchant/jobs', [JobController::class, 'store']);
    Route::put('/merchant/jobs/{jobPost}', [JobController::class, 'update']);
    Route::delete('/merchant/jobs/{jobPost}', [JobController::class, 'destroy']);
    Route::patch('/merchant/applications/{jobApplication}', [JobController::class, 'updateApplication']);

    Route::get('/merchant/jobs/{jobPost}/applicants', [JobController::class, 'merchantJobApplicants']);
    Route::get('/merchant/applications/{jobApplication}', [JobController::class, 'merchantApplicationDetail']);
    Route::get('/merchant/applications/{jobApplication}/feedback-report', [ApplicationFeedbackController::class, 'show']);
    Route::post('/merchant/applications/{jobApplication}/feedback-report', [ApplicationFeedbackController::class, 'save']);
    Route::post('/merchant/applications/{jobApplication}/feedback/categories', [ApplicationFeedbackController::class, 'storeCategory']);
    Route::put('/merchant/applications/{jobApplication}/feedback/categories/{category}', [ApplicationFeedbackController::class, 'updateCategory']);
    Route::delete('/merchant/applications/{jobApplication}/feedback/categories/{category}', [ApplicationFeedbackController::class, 'destroyCategory']);
    Route::get('/merchant/applications/{jobApplication}/documents/{documentId}', [JobController::class, 'merchantDownloadDocument']);

        // --- PELAPORAN MASALAH & PELANGGARAN (TUB-9) ---
    Route::get('/student/reports/options', [ReportController::class, 'formOptions']);
    Route::get('/student/reports', [ReportController::class, 'index']);
    Route::post('/student/reports', [ReportController::class, 'store']);
    Route::put('/student/reports/{recruitmentReport}', [ReportController::class, 'update']);
    Route::delete('/student/reports/{recruitmentReport}', [ReportController::class, 'destroy']);

    Route::get('/admin/reports', [ReportController::class, 'adminIndex']);
    Route::get('/admin/reports/{recruitmentReport}/evidence', [ReportController::class, 'adminDownloadEvidence']);
    Route::patch('/admin/reports/{recruitmentReport}', [ReportController::class, 'adminFollowUp']);
        

    Route::get('/merchant/notifications', [ReportController::class, 'merchantNotifications']);
    Route::patch('/merchant/notifications/{merchantNotification}/read', [ReportController::class, 'markNotificationRead']);


        // --- PUSAT BANTUAN & FAQ (TUB-182) ---
    Route::get('/help-faqs', [HelpFaqController::class, 'index']);
    Route::get('/admin/help-faqs', [HelpFaqController::class, 'adminIndex']);
    Route::post('/admin/help-faqs', [HelpFaqController::class, 'store']);
    Route::put('/admin/help-faqs/{helpFaq}', [HelpFaqController::class, 'update']);
    Route::delete('/admin/help-faqs/{helpFaq}', [HelpFaqController::class, 'destroy']);


    // --- JADWAL SELEKSI & PENILAIAN KANDIDAT ---
    Route::get('/merchant/schedules', [MerchantScheduleController::class, 'index']);
    Route::get('/merchant/schedules/candidates', [MerchantScheduleController::class, 'candidates']);
    Route::post('/merchant/schedules', [MerchantScheduleController::class, 'store']);
    Route::put('/merchant/schedules/{schedule}', [MerchantScheduleController::class, 'update']);
    Route::delete('/merchant/schedules/{schedule}', [MerchantScheduleController::class, 'destroy']);
    Route::get('/merchant/schedules/{schedule}/evaluation', [MerchantScheduleController::class, 'showEvaluation']);
    Route::post('/merchant/schedules/{schedule}/evaluation', [MerchantScheduleController::class, 'saveEvaluation']);

    Route::prefix('admin/reference-data')->group(function () {
        Route::get('/', [AdminReferenceDataController::class, 'index']);
        Route::post('/campuses', [AdminReferenceDataController::class, 'storeCampus']);
        Route::put('/campuses/{campus}', [AdminReferenceDataController::class, 'updateCampus']);
        Route::delete('/campuses/{campus}', [AdminReferenceDataController::class, 'destroyCampus']);
        Route::post('/study-programs', [AdminReferenceDataController::class, 'storeStudyProgram']);
        Route::put('/study-programs/{studyProgram}', [AdminReferenceDataController::class, 'updateStudyProgram']);
        Route::delete('/study-programs/{studyProgram}', [AdminReferenceDataController::class, 'destroyStudyProgram']);
        Route::post('/job-categories', [AdminReferenceDataController::class, 'storeJobCategory']);
        Route::put('/job-categories/{jobCategory}', [AdminReferenceDataController::class, 'updateJobCategory']);
        Route::delete('/job-categories/{jobCategory}', [AdminReferenceDataController::class, 'destroyJobCategory']);
        Route::post('/job-subcategories', [AdminReferenceDataController::class, 'storeJobSubcategory']);
        Route::put('/job-subcategories/{jobSubcategory}', [AdminReferenceDataController::class, 'updateJobSubcategory']);
        Route::delete('/job-subcategories/{jobSubcategory}', [AdminReferenceDataController::class, 'destroyJobSubcategory']);
    });

    // --- BADGE & PENCAPAIAN MAHASISWA (TUB-180) ---
    Route::get('/admin/badges', [BadgeController::class, 'adminIndex']);
    Route::post('/admin/badges', [BadgeController::class, 'store']);
    Route::match(['put', 'post'], '/admin/badges/{badge}', [BadgeController::class, 'update']);
    Route::delete('/admin/badges/{badge}', [BadgeController::class, 'destroy']);
    Route::get('/admin/user-badges', [BadgeController::class, 'userBadgeIndex']);
    Route::post('/admin/badges/achievements/{userBadge}/revoke', [BadgeController::class, 'revokeUserBadge']);
    Route::delete('/admin/user-badges/{userBadge}', [BadgeController::class, 'destroyUserBadge']);
    Route::get('/student/badges', [BadgeController::class, 'studentBadges']);

    // --- LOGBOOK AKTIVITAS KERJA (TUB-181) ---
    Route::get('/student/logbooks', [WorkLogbookController::class, 'studentIndex']);
    Route::post('/student/logbooks', [WorkLogbookController::class, 'studentStore']);
    Route::match(['put', 'post'], '/student/logbooks/{workLogbook}', [WorkLogbookController::class, 'studentUpdate']);
    Route::delete('/student/logbooks/{workLogbook}', [WorkLogbookController::class, 'studentDestroy']);
    Route::get('/merchant/logbooks', [WorkLogbookController::class, 'merchantIndex']);
    Route::post('/merchant/logbooks/{workLogbook}/verify', [WorkLogbookController::class, 'merchantVerify']);
    Route::post('/merchant/logbooks/{workLogbook}/request-revision', [WorkLogbookController::class, 'merchantRequestRevision']);

    Route::get('/merchant/profile', [MerchantProfileController::class, 'show']);
    Route::put('/merchant/profile', [MerchantProfileController::class, 'update']);
    Route::delete('/merchant/profile', [MerchantProfileController::class, 'destroy']);

    Route::post('/merchant/verification', [MerchantVerificationController::class, 'submit']);
    Route::post('/student/verification', [StudentVerificationController::class, 'submit']);
    Route::get('/student/verification-status', [StudentVerificationController::class, 'status']);
    Route::get('/admin/verifications', [AdminVerificationController::class, 'index']);
    Route::get('/admin/verifications/{type}/{profileId}/document', [AdminVerificationController::class, 'streamDocument']);
    Route::get('/admin/verifications/{type}/{profileId}/documents/{documentId}', [AdminVerificationController::class, 'streamDocument']);
    Route::post('/admin/verifications/batch-approve', [AdminVerificationController::class, 'batchApprove']);
    Route::post('/admin/verifications/{type}/{id}/approve', [AdminVerificationController::class, 'approve']);
    Route::post('/admin/verifications/{type}/{id}/request-revision', [AdminVerificationController::class, 'requestRevision']);
    Route::post('/admin/verifications/{type}/{id}/reject', [AdminVerificationController::class, 'reject']);
    Route::get('/admin/merchant-verifications', [MerchantVerificationController::class, 'index']);
    Route::get('/admin/merchant-verifications/documents/{document}', [MerchantVerificationController::class, 'downloadDocument']);
    Route::post('/admin/merchant-verifications/{merchantProfile}/approve', [MerchantVerificationController::class, 'approve']);
    Route::post('/admin/merchant-verifications/{merchantProfile}/reject', [MerchantVerificationController::class, 'reject']);

    // --- DASHBOARD ---
    Route::get('/dashboard/summary', [DashboardController::class, 'summary']);
    Route::get('/admin/dashboard', [DashboardController::class, 'adminSummary']);

    // --- PROFILE ---
    Route::get('/profile',            [ProfileController::class, 'show']);
    Route::put('/profile',            [ProfileController::class, 'update']);
    Route::post('/profile/photo',     [ProfileController::class, 'uploadPhoto']);

    // --- SKILLS ---
    Route::post('/profile/skills',        [ProfileController::class, 'addSkill']);
    Route::delete('/profile/skills/{id}', [ProfileController::class, 'deleteSkill']);

    // --- AVAILABILITY ---
    Route::put('/profile/availability', [ProfileController::class, 'updateAvailability']);

    // --- CV ---
    Route::get('/cv',                   [CvController::class, 'index']);
    Route::get('/cv/{id}',              [CvController::class, 'show']);
    Route::post('/cv/upload',           [CvController::class, 'upload']);
    Route::post('/cv/builder',          [CvController::class, 'storeBuilder']);
    Route::put('/cv/{id}',              [CvController::class, 'update']);
    Route::patch('/cv/{id}/set-primary', [CvController::class, 'setPrimary']);
    Route::delete('/cv/{id}',           [CvController::class, 'destroy']);

    // --- ACTIVITY LOG (read-only) ---
    Route::get('/activity-logs', [ActivityLogController::class, 'index']);
    Route::get('/admin/audit-exports', [AuditExportController::class, 'index']);
    Route::post('/admin/audit-exports', [AuditExportController::class, 'store']);
    Route::get('/admin/audit-exports/{auditExportRequest}', [AuditExportController::class, 'show']);
    Route::put('/admin/audit-exports/{auditExportRequest}', [AuditExportController::class, 'update']);
    Route::delete('/admin/audit-exports/{auditExportRequest}', [AuditExportController::class, 'destroy']);
    Route::get('/admin/audit-exports/{auditExportRequest}/download', [AuditExportController::class, 'download']);

    // --- PORTFOLIO ---
    Route::get('/portfolio',          [PortfolioController::class, 'index']);
    Route::post('/portfolio',         [PortfolioController::class, 'store']);
    Route::get('/portfolio/{id}',     [PortfolioController::class, 'show']);
    Route::put('/portfolio/{id}',     [PortfolioController::class, 'update']);
    Route::delete('/portfolio/{id}',  [PortfolioController::class, 'destroy']);

    // --- MATERI EDUKASI (TUB-177) ---
    Route::get('/education-materials', [EducationMaterialController::class, 'index']);
    Route::post('/education-materials', [EducationMaterialController::class, 'store']);
    Route::get('/education-materials/{educationMaterial}', [EducationMaterialController::class, 'show']);
    Route::put('/education-materials/{educationMaterial}', [EducationMaterialController::class, 'update']);
    Route::delete('/education-materials/{educationMaterial}', [EducationMaterialController::class, 'destroy']);
    Route::patch('/education-materials/{educationMaterial}/progress', [EducationMaterialController::class, 'updateProgress']);
    Route::post('/education-materials/{educationMaterial}/submit-quiz', [EducationMaterialController::class, 'submitQuiz']);
    Route::post('/education-materials/{educationMaterial}/practice', [EducationMaterialController::class, 'submitPractice']);

    // --- KOMUNITAS MAHASISWA (TUB-186) ---
    Route::get('/communities', [CommunityController::class, 'index']);
    Route::post('/communities', [CommunityController::class, 'store']);
    Route::get('/communities/{community}', [CommunityController::class, 'show']);
    Route::put('/communities/{community}', [CommunityController::class, 'update']);
    Route::delete('/communities/{community}', [CommunityController::class, 'destroy']);
    Route::post('/communities/{community}/join', [CommunityController::class, 'join']);
    Route::delete('/communities/{community}/leave', [CommunityController::class, 'leave']);
    Route::delete('/communities/{community}/members/{memberUserId}', [CommunityController::class, 'removeMember']);

    Route::get('/community-posts', [CommunityPostController::class, 'index']);
    Route::post('/community-posts', [CommunityPostController::class, 'store']);
    Route::put('/community-posts/{communityPost}', [CommunityPostController::class, 'update']);
    Route::delete('/community-posts/{communityPost}', [CommunityPostController::class, 'destroy']);
    Route::post('/community-posts/{communityPost}/pin', [CommunityPostController::class, 'togglePin']);
    Route::post('/community-posts/{communityPost}/like', [CommunityPostController::class, 'toggleLike']);
    Route::post('/community-posts/{communityPost}/bookmark', [CommunityPostController::class, 'toggleBookmark']);
    Route::get('/community-posts/{communityPost}/comments', [CommunityPostController::class, 'comments']);
    Route::post('/community-posts/{communityPost}/comments', [CommunityPostController::class, 'storeComment']);
    Route::delete('/community-posts/{communityPost}/comments/{comment}', [CommunityPostController::class, 'destroyComment']);
});
