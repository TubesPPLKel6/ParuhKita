import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AdminPusatBantuan from './pages/admin/AdminPusatBantuan';
import PusatBantuan from './pages/PusatBantuan';


const ProtectedRoute = lazy(() => import('./components/ProtectedRoute'));
const StudentShell = lazy(() => import('./components/student/StudentShell'));
const AdminLayout = lazy(() => import('./components/AdminLayout'));

const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const KesiapanKarier = lazy(() => import('./pages/student/KesiapanKarier'));
const MateriEdukasi = lazy(() => import('./pages/student/MateriEdukasi'));
const MateriEdukasiDetail = lazy(() => import('./pages/student/MateriEdukasiDetail'));
const CariLowongan = lazy(() => import('./pages/student/CariLowongan'));
const DetailLowongan = lazy(() => import('./pages/student/DetailLowongan'));
const LamarLowongan = lazy(() => import('./pages/student/LamarLowongan'));
const Komunitas = lazy(() => import('./pages/student/Komunitas'));
const CommunityDetail = lazy(() => import('./pages/student/CommunityDetail'));
const SurveiKelayakan = lazy(() => import('./pages/student/SurveiKelayakan'));
const LamaranSaya = lazy(() => import('./pages/student/LamaranSaya'));
const DetailStatusLamaran = lazy(() => import('./pages/student/DetailStatusLamaran'));
const DetailLamaranAnda = lazy(() => import('./pages/DetailLamaranAnda'));
const DokumenMasukan = lazy(() => import('./pages/DokumenMasukan'));
const Dashboard = lazy(() => import('./pages/student/Dashboard'));
const Profile = lazy(() => import('./pages/student/Profile'));
const CvList = lazy(() => import('./pages/student/CvList'));
const PortfolioList = lazy(() => import('./pages/student/PortfolioList'));
const SavedJobs = lazy(() => import('./pages/student/SavedJobs'));
const Notifikasi = lazy(() => import('./pages/student/Notifikasi'));
const LaporMasalah = lazy(() => import('./pages/student/LaporMasalah'));
const LogbookKerja = lazy(() => import('./pages/student/LogbookKerja'));
const StudentActivityLog = lazy(() => import('./pages/student/StudentActivityLog'));
const StudentServiceOffers = lazy(() => import('./pages/student/StudentServiceOffers'));
const StudentServiceOrders = lazy(() => import('./pages/student/StudentServiceOrders'));
const Messages = lazy(() => import('./pages/Messages'));
const BlockedUsers = lazy(() => import('./pages/BlockedUsers'));
const MerchantDashboard = lazy(() => import('./pages/merchant/MerchantDashboard'));
const MerchantServiceCatalog = lazy(() => import('./pages/merchant/MerchantServiceCatalog'));
const MerchantServiceDetail = lazy(() => import('./pages/merchant/MerchantServiceDetail'));
const MerchantServiceOrders = lazy(() => import('./pages/merchant/MerchantServiceOrders'));
const MerchantJobs = lazy(() => import('./pages/merchant/MerchantJobs'));
const MerchantJadwal = lazy(() => import('./pages/MerchantJadwal'));
const MerchantFeedback = lazy(() => import('./pages/MerchantFeedback'));
const MerchantFeedbackSuccess = lazy(() => import('./pages/MerchantFeedbackSuccess'));
const MerchantCandidates = lazy(() => import('./pages/MerchantCandidates'));
const KelolaPelamarLowongan = lazy(() => import('./pages/merchant/KelolaPelamarLowongan'));
const DetailPelamar = lazy(() => import('./pages/merchant/DetailPelamar'));
const DashboardSurveiMerchant = lazy(() => import('./pages/merchant/DashboardSurveiMerchant'));
const MerchantProfile = lazy(() => import('./pages/merchant/MerchantProfile'));
const MerchantSettings = lazy(() => import('./pages/merchant/MerchantSettings'));
const MerchantActivityLog = lazy(() => import('./pages/merchant/MerchantActivityLog'));
const MerchantLogbooks = lazy(() => import('./pages/merchant/MerchantLogbooks'));
const MerchantQuickReplyTemplates = lazy(() => import('./pages/merchant/MerchantQuickReplyTemplates'));
const MerchantTalentSearch = lazy(() => import('./pages/merchant/MerchantTalentSearch'));
const MerchantTalentDetail = lazy(() => import('./pages/merchant/MerchantTalentDetail'));
const MerchantShortlists = lazy(() => import('./pages/merchant/MerchantShortlists'));
const MerchantWorkHistory = lazy(() => import('./pages/merchant/MerchantWorkHistory'));
const MerchantShell = lazy(() => import('./components/merchant/MerchantShell'));
const RiwayatKinerja = lazy(() => import('./pages/student/RiwayatKinerja'));
const AdminMerchantVerifications = lazy(() => import('./pages/admin/AdminMerchantVerifications'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminVerifications = lazy(() => import('./pages/admin/AdminVerifications'));
const PublicMerchantProfile = lazy(() => import('./pages/shared/PublicMerchantProfile'));
const AdminReferenceData = lazy(() => import('./pages/admin/AdminReferenceData'));
const AdminBadges = lazy(() => import('./pages/admin/AdminBadges'));
const AdminCampusForm = lazy(() => import('./pages/admin/AdminCampusForm'));
const AdminMasterForm = lazy(() => import('./pages/admin/AdminMasterForm'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminPengaduan = lazy(() => import('./pages/admin/AdminPengaduan'));
const AdminActivityLog = lazy(() => import('./pages/admin/AdminActivityLog'));
const AdminReportsAudit = lazy(() => import('./pages/admin/AdminReportsAudit'));

// Layout Standar Mahasiswa //
function AppLayout({ children }) {
  return (
    <StudentShell>{children}</StudentShell>
  );
}

// Layout Khusus Merchant //
function MerchantLayout({ children }) {
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#F6F9FC]" role="status" aria-live="polite">
            <div className="flex flex-col items-center gap-3">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#00B4D8] border-t-transparent"></div>
              <p className="text-sm font-medium text-[#536B82]">Memuat halaman...</p>
            </div>
          </div>
        }>
        <Routes>
          {/* ================= PUBLIC ROUTES ================= */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* ================= PROTECTED ROUTES (MERCHANT) ================= */}
          <Route
            path="/merchant/dashboard"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantLayout>
                  <MerchantDashboard />
                </MerchantLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/messages"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <Messages />
              </ProtectedRoute>
            }
          />
          <Route
            path="/daftar-blokir"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa', 'merchant']}>
                <BlockedUsers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/messages/templates"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantQuickReplyTemplates />
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/jobs"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantLayout>
                  <MerchantJobs />
                </MerchantLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/services"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantServiceCatalog />
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/services/:serviceOfferId"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantServiceDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/service-orders"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantServiceOrders />
              </ProtectedRoute>
            }
          />

          <Route
            path="/merchant/candidates"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantCandidates />
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/talent-search"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantTalentSearch />
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/talent-search/:studentId"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantTalentDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/shortlists"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantShortlists />
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/work-history"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantWorkHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/jobs/:jobId/applicants"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantLayout>
                  <KelolaPelamarLowongan />
                </MerchantLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/applications/:applicationId"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantLayout>
                  <DetailPelamar />
                </MerchantLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/applications/:applicationId/feedback"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantFeedback />
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/applications/:applicationId/feedback/success"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantFeedbackSuccess />
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/surveys"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantLayout>
                  <DashboardSurveiMerchant />
                </MerchantLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/jadwal"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantJadwal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/profile"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantLayout>
                  <MerchantProfile />
                </MerchantLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/settings"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantLayout>
                  <MerchantSettings />
                </MerchantLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/logbook-kerja"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantLogbooks />
              </ProtectedRoute>
            }
          />
          <Route
            path="/merchant/log-aktivitas"
            element={
              <ProtectedRoute allowedRoles={['merchant']}>
                <MerchantActivityLog />
              </ProtectedRoute>
            }
          />
            <Route
         path="/merchant/pusat-bantuan"
         element={
           <ProtectedRoute allowedRoles={['merchant']}>
             <MerchantShell active="Pusat bantuan">
               <PusatBantuan />
                </MerchantShell>
              </ProtectedRoute>
              }
            />
           <Route
             path="/admin/dashboard"
             element={
               <ProtectedRoute allowedRoles={['admin']}>
                 <AdminLayout><AdminDashboard /></AdminLayout>
               </ProtectedRoute>
             }
           />
           <Route
             path="/admin/users"
             element={
               <ProtectedRoute allowedRoles={['admin']}>
                 <AdminLayout><AdminUsers /></AdminLayout>
               </ProtectedRoute>
             }
           />
           <Route
             path="/admin/verifikasi-dokumen"
             element={
               <ProtectedRoute allowedRoles={['admin']}>
                 <AdminLayout><AdminVerifications /></AdminLayout>
               </ProtectedRoute>
             }
           />
           <Route
             path="/admin/merchant-verifications"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                 <AdminLayout><AdminMerchantVerifications /></AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reference-data"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout><AdminReferenceData /></AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/badges"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout><AdminBadges /></AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reference-data/campuses/new"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout><AdminCampusForm /></AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reference-data/study-programs/new"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout><AdminMasterForm type="study_programs" /></AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reference-data/job-categories/new"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout><AdminMasterForm type="job_categories" /></AdminLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout><AdminPengaduan /></AdminLayout>
            </ProtectedRoute>
           }
          />
          <Route
            path="/admin/laporan-audit"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout><AdminReportsAudit /></AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/log-aktivitas"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminActivityLog />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/audit-exports"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Navigate to="/admin/laporan-audit#ekspor-audit" replace />
              </ProtectedRoute>
            }
          />
               <Route
            path="/admin/help-center"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
           <AdminLayout> <AdminPusatBantuan /> </AdminLayout>
         </ProtectedRoute>
       }
     />



          {/* ================= APP ENTRY ================= */}
          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />
          {/* ================= PROTECTED ROUTES (MAHASISWA) ================= */}
          <Route
            path="/kesiapan-karier"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <KesiapanKarier />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/materi-edukasi"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <MateriEdukasi />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/materi-edukasi/:materialId"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <MateriEdukasiDetail />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/lowongan"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <CariLowongan />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/lowongan/tersimpan"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <SavedJobs />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifikasi"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <Notifikasi />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/pesan"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <Messages />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lowongan/:jobId"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <DetailLowongan />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/lowongan/:jobId/lamar"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <LamarLowongan />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/perusahaan/:id"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <PublicMerchantProfile />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/komunitas"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <Komunitas />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/komunitas/survei"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <SurveiKelayakan />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/komunitas/:communityId"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <CommunityDetail />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/lapor-masalah"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <LaporMasalah />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/logbook-kerja"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <LogbookKerja />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/log-aktivitas"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <StudentActivityLog />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/service-offers"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout><StudentServiceOffers /></AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/service-orders"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout><StudentServiceOrders /></AppLayout>
              </ProtectedRoute>
            }
          />


          <Route
            path="/lamaran"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <LamaranSaya />
              </ProtectedRoute>
            }
          />
          <Route
            path="/riwayat-kinerja"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <RiwayatKinerja />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lamaran/:applicationId"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <DetailStatusLamaran />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lamaran/:applicationId/rekomendasi"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <DetailLamaranAnda />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lamaran/:applicationId/dokumen-masukan"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <DokumenMasukan />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <Dashboard />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/profil"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <Profile />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/cv"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <CvList />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/portofolio"
            element={
              <ProtectedRoute allowedRoles={['mahasiswa']}>
                <AppLayout>
                  <PortfolioList />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route path="/portfolio" element={<Navigate to="/portofolio" replace />} />

          <Route
            path="/pusat-bantuan"
            element={
         <ProtectedRoute allowedRoles={['mahasiswa']}>
           <AppLayout> <PusatBantuan /> </AppLayout>
         </ProtectedRoute>
       }
     />


          {/* Fallback Route */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
