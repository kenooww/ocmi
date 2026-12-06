<?php 
use App\Http\Controllers\Admin\AdminController;
use App\Http\Controllers\Admin\JobEndorsementController;
use App\Http\Controllers\Admin\JobPostingController;
use App\Http\Controllers\ClientAuthController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\HomepageController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', HomepageController::class)->name('home');
Route::get('/homepage', HomepageController::class)->name('homepage');

Route::get('/inquiry', [\App\Http\Controllers\InquiryController::class, 'create'])->name('inquiry.create');
Route::post('/inquiry', [\App\Http\Controllers\InquiryController::class, 'store'])->middleware('throttle:5,1')->name('inquiry.store');

// Admin login (serve Breeze login at /admin/login)
Route::middleware('guest')->get('/admin/login', [AuthenticatedSessionController::class, 'create'])->name('admin.login');
Route::middleware('guest')->post('/admin/login', [AuthenticatedSessionController::class, 'store'])->name('admin.login.submit');
Route::get('/admin', function () {
    return auth()->check()
        ? redirect()->route('admin.dashboard.index')
        : redirect()->route('admin.login');
})->name('admin.entry');

// Dashboard route used by Laravel Breeze after admin login.
Route::middleware(['auth'])->get('admin/dashboard', [AdminController::class, 'dashboard'])->name('dashboard');
 
// Admin Panel Routes (Protected by standard 'auth' middleware)
Route::middleware(['auth'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/inquiries', [\App\Http\Controllers\Admin\InquiryController::class, 'index'])->name('inquiries.index');
    Route::post('/inquiries', [\App\Http\Controllers\Admin\InquiryController::class, 'store'])->name('inquiries.store');
    Route::patch('/inquiries/{inquiry}/status', [\App\Http\Controllers\Admin\InquiryController::class, 'updateStatus'])->name('inquiries.status.update');
    Route::get('/documents', [AdminController::class, 'documentsIndex'])->name('documents.index');
    Route::get('/documents/{client}/{folder}/{document}/view', [AdminController::class, 'viewSeafarerDocument'])->name('documents.view');
    Route::get('/documents/{client}/{folder}/{document}/download', [AdminController::class, 'downloadSeafarerDocument'])->name('documents.download');
    Route::get('/dashboard', [AdminController::class, 'dashboard'])->name('dashboard.index');
    Route::get('/applicant-monitoring', [AdminController::class, 'applicantMonitoring'])->name('applicant-monitoring.index');
    Route::get('/applicant-monitoring/create', [AdminController::class, 'createApplicantMonitoring'])->name('applicant-monitoring.create');
    Route::post('/applicant-monitoring', [AdminController::class, 'storeApplicantMonitoring'])->name('applicant-monitoring.store');
    Route::get('/applicant-monitoring/{monitoring}', [AdminController::class, 'showApplicantMonitoring'])->name('applicant-monitoring.show');
    Route::put('/applicant-monitoring/{monitoring}', [AdminController::class, 'updateApplicantMonitoring'])->name('applicant-monitoring.update');
    Route::delete('/applicant-monitoring/{monitoring}', [AdminController::class, 'deleteApplicantMonitoring'])->name('applicant-monitoring.destroy');
    Route::get('/reports/applicant-monitoring', [AdminController::class, 'applicantMonitoringReport'])->name('reports.applicant-monitoring.index');
    Route::get('/reports/applicant-monitoring/export', [AdminController::class, 'exportApplicantMonitoringReport'])->name('reports.applicant-monitoring.export');
    Route::get('/reports/applicant-status', [AdminController::class, 'applicantStatusReport'])->name('reports.applicant-status.index');
    Route::get('/reports/applicant-status/export', [AdminController::class, 'exportApplicantStatusReport'])->name('reports.applicant-status.export');
    Route::get('/reports/inquiries/export', [AdminController::class, 'exportInquiriesReport'])->name('reports.inquiries.export');
    Route::get('/reports/inquiries', [AdminController::class, 'inquiriesReport'])->name('reports.inquiries.index');
    Route::get('/preferences', [AdminController::class, 'preferences'])->name('preferences.edit');
    Route::put('/preferences', [AdminController::class, 'updatePreferences'])->name('preferences.update');
    Route::post('/logout', [AdminController::class, 'logout'])->name('logout');
    Route::get('/certificates/stcw', [AdminController::class, 'stcwCertificates'])->name('certificates.stcw.index');
    Route::post('/certificates/stcw', [AdminController::class, 'storeStcwCertificate'])->name('certificates.stcw.store');
    Route::put('/certificates/stcw/{certificate}', [AdminController::class, 'updateStcwCertificate'])->name('certificates.stcw.update');
    Route::delete('/certificates/stcw/{certificate}', [AdminController::class, 'deleteStcwCertificate'])->name('certificates.stcw.destroy');
    Route::get('/certificates/offshore-training', [AdminController::class, 'offshoreTrainings'])->name('certificates.offshore-training.index');
    Route::post('/certificates/offshore-training', [AdminController::class, 'storeOffshoreTraining'])->name('certificates.offshore-training.store');
    Route::put('/certificates/offshore-training/{training}', [AdminController::class, 'updateOffshoreTraining'])->name('certificates.offshore-training.update');
    Route::delete('/certificates/offshore-training/{training}', [AdminController::class, 'deleteOffshoreTraining'])->name('certificates.offshore-training.destroy');
    Route::get('/ranks', [AdminController::class, 'ranks'])->name('ranks.index');
    Route::post('/ranks', [AdminController::class, 'storeRank'])->name('ranks.store');
    Route::put('/ranks/{rank}', [AdminController::class, 'updateRank'])->name('ranks.update');
    Route::delete('/ranks/{rank}', [AdminController::class, 'deleteRank'])->name('ranks.destroy');
    Route::get('/principals', [AdminController::class, 'principals'])->name('principals.index');
    Route::post('/principals', [AdminController::class, 'storePrincipal'])->name('principals.store');
    Route::put('/principals/{principal}', [AdminController::class, 'updatePrincipal'])->name('principals.update');
    Route::delete('/principals/{principal}', [AdminController::class, 'deletePrincipal'])->name('principals.destroy');

    Route::get('/job-postings', [JobPostingController::class, 'index'])->name('job-postings.index');
    Route::post('/job-postings', [JobPostingController::class, 'store'])->name('job-postings.store');
    Route::put('/job-postings/{jobPosting}', [JobPostingController::class, 'update'])->name('job-postings.update');
    Route::delete('/job-postings/{jobPosting}', [JobPostingController::class, 'destroy'])->middleware('admin.role')->name('job-postings.destroy');
    Route::patch('/job-postings/{jobPosting}/status', [JobPostingController::class, 'updateStatus'])->name('job-postings.status.update');
    Route::get('/job-postings/{jobPosting}/print', [JobEndorsementController::class, 'print'])->name('job-postings.print');
    Route::get('/job-postings/{jobPosting}/endorsements', [JobEndorsementController::class, 'index'])->name('job-postings.endorsements.index');
    Route::post('/job-postings/{jobPosting}/endorsements', [JobEndorsementController::class, 'store'])->name('job-postings.endorsements.store');
    Route::patch('/job-postings/{jobPosting}/endorsements/{endorsement}', [JobEndorsementController::class, 'update'])
        ->scopeBindings()->name('job-postings.endorsements.update');
    Route::delete('/job-postings/{jobPosting}/endorsements/{endorsement}', [JobEndorsementController::class, 'destroy'])
        ->scopeBindings()->name('job-postings.endorsements.destroy');

    Route::middleware('admin.role')->group(function () {
        Route::get('/company-settings', [AdminController::class, 'companySettings'])->name('company-settings.edit');
        Route::put('/company-settings', [AdminController::class, 'updateCompanySettings'])->name('company-settings.update');
        Route::get('/users', [AdminController::class, 'usersIndex'])->name('users.index');
        Route::post('/users', [AdminController::class, 'storeUser'])->name('users.store');
        Route::put('/users/{user}', [AdminController::class, 'updateUser'])->name('users.update');
        Route::put('/users/{user}/password', [AdminController::class, 'resetUserPassword'])->name('users.password');
        Route::delete('/users/{user}', [AdminController::class, 'deleteUser'])->name('users.destroy');
    });

    Route::get('/seafarers', [AdminController::class, 'clientsIndex'])->name('seafarers.index');
    Route::post('/seafarers', [AdminController::class, 'storeClient'])->name('seafarers.store');
    Route::get('/seafarers/{client}/print-preview', [AdminController::class, 'printPreview'])->name('seafarers.print-preview');
    Route::get('/seafarers/{client}/flex-fleet/sea-service.xlsx', [AdminController::class, 'exportFlexFleetSeaService'])->name('seafarers.flex-fleet.sea-service');
    Route::get('/seafarers/{client}/resume', [AdminController::class, 'viewClientResume'])->name('seafarers.resume.view');
    Route::get('/seafarers/{client}/resume/file', [AdminController::class, 'inlineClientResume'])->name('seafarers.resume.file');
    Route::get('/seafarers/{client}/resume/download', [AdminController::class, 'downloadClientResume'])->name('seafarers.resume.download');
    Route::get('/seafarers/{client}/attachments/{folder}/download', [AdminController::class, 'downloadClientAttachmentsFolder'])->name('seafarers.attachments.download');
    Route::put('/seafarers/{client}/application-status', [AdminController::class, 'updateApplicationStatus'])->name('seafarers.application-status.update');
    Route::get('/seafarers/{client}', [AdminController::class, 'showClient'])->name('seafarers.show');
    Route::put('/seafarers/{client}', [AdminController::class, 'updateClient'])->name('seafarers.update');
    Route::delete('/seafarers/{client}', [AdminController::class, 'deleteClient'])->name('seafarers.destroy');
    Route::get('/contracts', [\App\Http\Controllers\Admin\SeafarerContractController::class, 'index'])->name('contracts.index');
    Route::get('/contracts/create', [\App\Http\Controllers\Admin\SeafarerContractController::class, 'create'])->name('contracts.create');
    Route::post('/contracts', [\App\Http\Controllers\Admin\SeafarerContractController::class, 'store'])->name('contracts.store');
    Route::get('/contracts/{contract}/edit', [\App\Http\Controllers\Admin\SeafarerContractController::class, 'edit'])->name('contracts.edit');
    Route::put('/contracts/{contract}', [\App\Http\Controllers\Admin\SeafarerContractController::class, 'update'])->name('contracts.update');
    Route::patch('/contracts/{contract}/status', [\App\Http\Controllers\Admin\SeafarerContractController::class, 'updateStatus'])->name('contracts.status.update');
    Route::delete('/contracts/{contract}', [\App\Http\Controllers\Admin\SeafarerContractController::class, 'destroy'])->name('contracts.destroy');
    Route::get('/contracts/{contract}/print', [\App\Http\Controllers\Admin\SeafarerContractController::class, 'print'])->name('contracts.print');

    Route::get('/payroll', [\App\Http\Controllers\Admin\PayrollController::class, 'index'])->name('payroll.index');
    Route::get('/payroll/create-period', [\App\Http\Controllers\Admin\PayrollController::class, 'create'])->name('payroll.create');
    Route::post('/payroll/periods', [\App\Http\Controllers\Admin\PayrollController::class, 'store'])->name('payroll.store');
    Route::get('/payroll/periods/{period}', [\App\Http\Controllers\Admin\PayrollController::class, 'show'])->name('payroll.show');
    Route::patch('/payroll/entries/{entry}/status', [\App\Http\Controllers\Admin\PayrollController::class, 'updateEntryStatus'])->name('payroll.entries.status');
    Route::delete('/payroll/periods/{period}', [\App\Http\Controllers\Admin\PayrollController::class, 'destroy'])->name('payroll.destroy');
});
Route::post('/logout', [AdminController::class, 'logout'])->name('logout');


// Client Portal Login & Dashboard
Route::middleware('seafarer.live')->group(function () {
    Route::get('/seafarers', function () {
        return auth('client')->check()
            ? redirect()->route('seafarers.dashboard')
            : redirect()->route('seafarers.login');
    })->name('seafarers.entry');
    Route::get('/seafarers/login', [ClientAuthController::class, 'showLogin'])->name('seafarers.login');
    Route::get('/seafarers/register', [ClientAuthController::class, 'showGoogleRegister'])->name('seafarers.register');
    Route::get('/seafarers/register/google', [ClientAuthController::class, 'googleRedirect'])->name('seafarers.register.google');
    Route::get('/seafarers/register/google/callback', [ClientAuthController::class, 'googleCallback'])->name('seafarers.register.google.callback');
    Route::get('/seafarers/verify/{token}', [ClientAuthController::class, 'verify'])->name('seafarers.verify');
    Route::post('/seafarers/verification/resend', [ClientAuthController::class, 'resendVerification'])->name('seafarers.verification.resend');

    // Temporary test route to send a verification email to any address (use ?email=you@example.com)
    Route::get('/seafarers/test-verification', function (Request $request) {
        $email = $request->query('email');
        if (! $email) {
            return response('Provide ?email=you@example.com', 400);
        }

        $client = App\Models\Client::firstOrCreate(
            ['email' => $email],
            [
                'name' => 'Test User',
                'password' => bcrypt(\Illuminate\Support\Str::random(24)),
                'application_status' => App\Models\Client::DEFAULT_APPLICATION_STATUS,
            ]
        );

        $client->verification_token = \Illuminate\Support\Str::random(40);
        $client->save();

        $link = route('seafarers.verify', $client->verification_token);
        App\Jobs\SendClientVerificationEmail::dispatch($client, $link);

        return response('Verification email sent to ' . $email);
    });
    Route::post('/seafarers/login', [ClientAuthController::class, 'login']);

    Route::get('/seafarers/register/google/callback-debug', function () {
        \Log::info('Callback hit: '.request()->fullUrl());
        return 'ok';
    });

    Route::middleware(['auth:client'])->prefix('seafarers')->name('seafarers.')->group(function () {
        Route::get('/continue', [ClientAuthController::class, 'showContinueProfile'])->name('continue');
        Route::post('/continue', [ClientAuthController::class, 'continueProfile'])->name('update-profile');
        Route::patch('/continue', [ClientAuthController::class, 'continueProfile']);
        Route::put('/continue', [ClientAuthController::class, 'continueProfile']);
        Route::get('/password/mandatory', [ClientAuthController::class, 'showMandatoryPassword'])->name('password.mandatory');
        Route::put('/password/mandatory', [ClientAuthController::class, 'updateMandatoryPassword'])->name('password.mandatory.update');
        Route::get('/dashboard', [ClientAuthController::class, 'dashboard'])->name('dashboard');
        Route::get('/resume', [ClientAuthController::class, 'viewResume'])->name('resume.view');
        Route::get('/resume/file', [ClientAuthController::class, 'inlineResume'])->name('resume.file');
        Route::get('/resume/download', [ClientAuthController::class, 'downloadResume'])->name('resume.download');
        Route::get('/attachments/{folder}/download', [ClientAuthController::class, 'downloadAttachmentsFolder'])->name('attachments.download');
        Route::put('/password', [ClientAuthController::class, 'updatePassword'])->name('password.update');
        Route::post('/logout', [ClientAuthController::class, 'logout'])->name('logout');
    });
});



// Include default Breeze auth routes
require __DIR__.'/auth.php';
