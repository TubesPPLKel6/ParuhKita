import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import StudentShell from './components/student/StudentShell';


// Pages Mahasiswa 
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import KesiapanKarier from './pages/student/KesiapanKarier';
import MateriEdukasi from './pages/student/MateriEdukasi';
import MateriEdukasiDetail from './pages/student/MateriEdukasiDetail';
import CariLowongan from './pages/student/CariLowongan';
import DetailLowongan from './pages/student/DetailLowongan';
import LamarLowongan from './pages/student/LamarLowongan';
import Komunitas from './pages/student/Komunitas';
import CommunityDetail from './pages/student/CommunityDetail';
import SurveiKelayakan from './pages/student/SurveiKelayakan';
import LamaranSaya from './pages/student/LamaranSaya';
import DetailStatusLamaran from './pages/student/DetailStatusLamaran';
import DetailLamaranAnda from './pages/DetailLamaranAnda';
import DokumenMasukan from './pages/DokumenMasukan';
import Dashboard from './pages/student/Dashboard';
import Profile from './pages/student/Profile';
import CvList from './pages/student/CvList';
import PortfolioList from './pages/student/PortfolioList';
import SavedJobs from './pages/student/SavedJobs';
import Notifikasi from './pages/student/Notifikasi';
import LaporMasalah from './pages/student/LaporMasalah';
import LogbookKerja from './pages/student/LogbookKerja';
import StudentActivityLog from './pages/student/StudentActivityLog';
import Messages from './pages/Messages';


// Pages Merchant 
import MerchantDashboard from './pages/merchant/MerchantDashboard';
import MerchantJobs from './pages/merchant/MerchantJobs';
import MerchantJadwal from './pages/MerchantJadwal';
import MerchantFeedback from './pages/MerchantFeedback';
import MerchantFeedbackSuccess from './pages/MerchantFeedbackSuccess';
import MerchantCandidates from './pages/MerchantCandidates';
import KelolaPelamarLowongan from './pages/merchant/KelolaPelamarLowongan';
import DetailPelamar from './pages/merchant/DetailPelamar';
import DashboardSurveiMerchant from './pages/merchant/DashboardSurveiMerchant';
import MerchantProfile from './pages/merchant/MerchantProfile';
import MerchantSettings from './pages/merchant/MerchantSettings';
import MerchantActivityLog from './pages/merchant/MerchantActivityLog';
import MerchantLogbooks from './pages/merchant/MerchantLogbooks';
import MerchantQuickReplyTemplates from './pages/merchant/MerchantQuickReplyTemplates';
import MerchantTalentSearch from './pages/merchant/MerchantTalentSearch';
import MerchantTalentDetail from './pages/merchant/MerchantTalentDetail';
import MerchantShortlists from './pages/merchant/MerchantShortlists';
import MerchantWorkHistory from './pages/merchant/MerchantWorkHistory';
import RiwayatKinerja from './pages/student/RiwayatKinerja';
import AdminMerchantVerifications from './pages/admin/AdminMerchantVerifications';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminVerifications from './pages/admin/AdminVerifications';
import PublicMerchantProfile from './pages/shared/PublicMerchantProfile';
import AdminReferenceData from './pages/admin/AdminReferenceData';
import AdminBadges from './pages/admin/AdminBadges';
import AdminCampusForm from './pages/admin/AdminCampusForm';
import AdminMasterForm from './pages/admin/AdminMasterForm';
import AdminUsers from './pages/admin/AdminUsers';
import AdminLayout from './components/AdminLayout';
import AdminPengaduan from './pages/admin/AdminPengaduan';
import AdminActivityLog from './pages/admin/AdminActivityLog';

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
            path="/admin/log-aktivitas"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminActivityLog />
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

          {/* Fallback Route */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
