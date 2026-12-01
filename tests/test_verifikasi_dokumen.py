"""
Pengujian fungsional Selenium - ParuhKita, TUB-8: Verifikasi Identitas & Legalitas Usaha
Teknik  : Equivalence Partitioning (EP) dan Boundary Value Analysis (BVA)
Kasus   : TC.VRF.001.001 s.d. TC.VRF.004.002 (10 kasus) pada sheet "Verifikasi Admin"
Halaman : http://localhost:5173/admin/verifikasi-dokumen   Akun: admin@paruhkita.test / password123
Data    : VerificationDemoSeeder (pengajuan "Audit Mahasiswa pending" dan "Audit Merchant pending")

Persiapan: backend (8000) dan frontend (5173) hidup; atur PARUHKITA_API_DIR bila folder Laravel
bukan C:\\Kulyah5\\PPL\\ParuhKita\\paruhkita-api.
Data di-reset (php artisan db:seed --class=VerificationDemoSeeder) di awal modul dan setelah
setiap kasus yang memakai fixture `halaman_segar` (kasus yang mengubah status pengajuan).

Jalankan: pytest tests/test_tub8_verifikasi.py -v          Satu kasus: -k VRF_002_003
"""

import os
import pathlib
import subprocess

import pytest

# requests dengan graceful fallback ke urllib bila paket belum terinstall
try:
    import requests
except ImportError:
    requests = None
    import urllib.request
    import urllib.error

from selenium import webdriver
from selenium.common.exceptions import StaleElementReferenceException, TimeoutException
from selenium.webdriver import ActionChains
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

# --------------------------------------------------------------------------
# Konfigurasi
# --------------------------------------------------------------------------
BASE_URL = "http://localhost:5173"
API_URL = "http://127.0.0.1:8000"
PATH = "/admin/verifikasi-dokumen"
ADMIN = ("admin@paruhkita.test", "password123")
MAHASISWA = ("mahasiswa@paruhkita.test", "password123")
MERCHANT = ("merchant@paruhkita.test", "password123")
TIMEOUT = 20
# Path folder Laravel (paruhkita-api)
_DEFAULT_WIN_PATH = pathlib.Path(r"C:\Kulyah5\PPL\ParuhKita\paruhkita-api")
_RELATIVE_PATH = pathlib.Path(__file__).resolve().parents[1] / "paruhkita-api"

API_DIR = pathlib.Path(
    os.environ.get(
        "PARUHKITA_API_DIR",
        _DEFAULT_WIN_PATH if _DEFAULT_WIN_PATH.exists() else _RELATIVE_PATH,
    )
).resolve()

SCREENSHOT_DIR = pathlib.Path(__file__).resolve().parent / "screenshots"

# Data dari VerificationDemoSeeder
MHS_PENDING = "Audit Mahasiswa pending"
MHS_APPROVED = "Audit Mahasiswa approved"
MHS_REVISI = "Audit Mahasiswa revision_required"
MHS_DITOLAK = "Audit Mahasiswa rejected"
MRC_PENDING = "Audit Merchant pending"
MRC_APPROVED = "Audit Merchant approved"
MRC_REVISI = "Audit Merchant revision_required"
MRC_DITOLAK = "Audit Merchant rejected"

CHECKLIST_MHS = [
    "Scan dokumen terbaca jelas tanpa blur",
    "Nama dan NIM sesuai profil",
    "Status mahasiswa masih aktif",
    "Kampus tercatat di data master",
]
CHECKLIST_MRC = [
    "Dokumen legalitas lengkap",
    "Nomor dan identitas usaha sesuai",
    "Lokasi operasional dapat diverifikasi",
    "Komitmen kerja layak mahasiswa",
]
CATATAN_REVISI = "Foto dokumen terpotong pada bagian masa berlaku. Harap unggah ulang."
CATATAN_TOLAK = "Data tidak dapat diverifikasi sebagai mahasiswa aktif."

# --------------------------------------------------------------------------
# Selektor (satu tempat, mudah diganti bila UI berubah)
# --------------------------------------------------------------------------
LOGIN_EMAIL = (By.CSS_SELECTOR, "input[type='email']")
LOGIN_PASSWORD = (By.CSS_SELECTOR, "input[type='password']")
LOGIN_SUBMIT = (By.CSS_SELECTOR, "button[type='submit']")

JUDUL = (By.CSS_SELECTOR, "section.verification-hero h1")
TOMBOL_BATCH = (By.CSS_SELECTOR, "button.verification-batch-button")
TOMBOL_MUAT_ULANG = (By.CSS_SELECTOR, "button.verification-refresh-button")
PILIH_SEMUA = (By.CSS_SELECTOR, "input[aria-label='Pilih semua']")
FILTER_STATUS = (By.CSS_SELECTOR, "select[aria-label='Filter status']")
KOLOM_CARI = (By.CSS_SELECTOR, "label.verification-search input")
BADAN_TABEL = (By.CSS_SELECTOR, "table.verification-table tbody")
SEMUA_BARIS = (By.CSS_SELECTOR, "table.verification-table tbody tr")
KOSONG = (By.CSS_SELECTOR, "td.verification-table-empty")
FOOTER_TABEL = (By.CSS_SELECTOR, ".verification-table-footer")
MODAL = (By.CSS_SELECTOR, "section.verification-modal")
JUDUL_MODAL = (By.CSS_SELECTOR, "#verification-modal-title")
TUTUP_MODAL = (By.CSS_SELECTOR, "section.verification-modal button[aria-label='Tutup']")
LATAR_MODAL = (By.CSS_SELECTOR, "div.verification-modal-backdrop")
CHECKBOX_CHECKLIST = (By.CSS_SELECTOR, ".verification-checklist input[type='checkbox']")
LABEL_CHECKLIST = (By.CSS_SELECTOR, ".verification-checklist label span")
CATATAN = (By.CSS_SELECTOR, ".verification-note-field textarea")
SETUJUI = (By.CSS_SELECTOR, "button.verification-approve")
MINTA_REVISI = (By.CSS_SELECTOR, "button.verification-revision")
TOLAK = (By.CSS_SELECTOR, "button.verification-reject")
ERROR_FORM = (By.CSS_SELECTOR, ".verification-form-error")
DOKUMEN_MODAL = (By.CSS_SELECTOR, ".verification-documents button")
STATUS_BADGE = "span.verification-status"


def BARIS(nama):
    return (By.XPATH, f"//table[contains(@class,'verification-table')]//tr[.//strong[normalize-space()='{nama}']]")


def NOTIFIKASI(teks):
    return (By.XPATH, f"//div[@role='status'][contains(normalize-space(), '{teks}')]")


def TAB(label):
    return (By.XPATH, f"//div[contains(@class,'verification-tabs')]//button[normalize-space()='{label}']")


# --------------------------------------------------------------------------
# Fungsi bantu
# --------------------------------------------------------------------------
def buat_driver():
    opsi = webdriver.ChromeOptions()
    opsi.add_argument("--disable-features=PasswordProtectionWarning")
    opsi.add_experimental_option("prefs", {
        "credentials_enable_service": False,
        "profile.password_manager_enabled": False,
    })
    d = webdriver.Chrome(options=opsi)
    d.maximize_window()
    return d


def login(d, akun):
    d.get(f"{BASE_URL}/login")
    WebDriverWait(d, TIMEOUT).until(EC.visibility_of_element_located(LOGIN_EMAIL)).send_keys(akun[0])
    d.find_element(*LOGIN_PASSWORD).send_keys(akun[1])
    d.find_element(*LOGIN_SUBMIT).click()
    WebDriverWait(d, 15).until(lambda x: "/login" not in x.current_url)


def reset_data_verifikasi():
    """Kembalikan data audit ke kondisi awal seeder."""
    if not API_DIR.exists():
        pytest.fail(f"Folder Laravel tidak ditemukan: {API_DIR}. Isi variabel lingkungan PARUHKITA_API_DIR.")
    try:
        subprocess.run(
            ["php", "artisan", "db:seed", "--class=VerificationDemoSeeder"],
            cwd=str(API_DIR),
            check=True,
            capture_output=True,
            text=True,
            shell=(os.name == "nt"),
            timeout=30,
        )
    except subprocess.CalledProcessError as e:
        pytest.fail(f"Gagal menjalankan seeder Laravel di {API_DIR}:\nSTDOUT: {e.stdout}\nSTDERR: {e.stderr}")
    except subprocess.TimeoutExpired:
        pytest.fail("Seeder Laravel timeout setelah 30 detik. Pastikan MySQL berjalan di port 3306.")
    except Exception as e:
        pytest.fail(f"Gagal mengeksekusi seeder di {API_DIR}: {e}")


def teks(el):
    """Teks asli elemen (textContent), tidak terpengaruh CSS text-transform: uppercase."""
    return (el.get_attribute("textContent") or "").strip()


def tunggu(d, lokasi):
    return WebDriverWait(d, TIMEOUT).until(EC.visibility_of_element_located(lokasi))


def tunggu_hingga(d, fungsi, pesan="", batas=TIMEOUT):
    return WebDriverWait(d, batas, ignored_exceptions=(StaleElementReferenceException,)).until(fungsi, pesan)


def klik_el(d, el):
    """Gulir elemen ke tengah layar lalu klik lewat JavaScript (tahan terhadap elemen yang tertutup)."""
    d.execute_script("arguments[0].scrollIntoView({block: 'center', inline: 'nearest'}); arguments[0].click();", el)
    return el


def klik(d, lokasi):
    return klik_el(d, tunggu(d, lokasi))


def isi_teks(d, lokasi, teks, percobaan=5):
    """Fokus lewat JavaScript, pilih seluruh isi, ketik lewat Input.insertText, lalu pastikan nilainya terisi."""
    terakhir = None
    for _ in range(percobaan):
        el = tunggu(d, lokasi)
        d.execute_script("arguments[0].scrollIntoView({block: 'center'}); arguments[0].focus(); arguments[0].select();", el)
        d.execute_cdp_cmd("Input.insertText", {"text": teks})
        try:
            tunggu_hingga(d, lambda x: el.get_attribute("value") == teks, "", 3)
            return el
        except TimeoutException:
            terakhir = el.get_attribute("value")
    raise AssertionError(f"Field '{lokasi[1]}' gagal diisi dengan {teks!r} (nilai terakhir: {terakhir!r})")


def tabel_selesai_dimuat(d):
    tunggu_hingga(d, lambda x: "Memuat pengajuan" not in x.find_element(*BADAN_TABEL).text,
                  "Tabel pengajuan tidak selesai dimuat")


def buka_halaman(d):
    d.get(f"{BASE_URL}{PATH}")
    tunggu(d, JUDUL)
    tabel_selesai_dimuat(d)


def pilih_status(d, label):
    Select(d.find_element(*FILTER_STATUS)).select_by_visible_text(label)


def stat(d, label):
    el = d.find_element(
        By.XPATH,
        f"//section[contains(@class,'verification-stat-grid')]//article[.//span[normalize-space()='{label}']]//strong",
    )
    return int(el.text.replace(".", "").replace(",", ""))


def semua_baris_berbadge(d, selektor, label):
    """Tunggu sampai tabel berisi minimal satu baris dan seluruh badge `selektor` bertuliskan `label`."""
    def cek(x):
        badge = x.find_elements(By.CSS_SELECTOR, f"table.verification-table tbody {selektor}")
        return bool(badge) and all(teks(b) == label for b in badge)
    tunggu_hingga(d, cek, f"Tidak semua baris berlabel '{label}'")


def buka_modal(d, nama):
    klik_el(d, tunggu(d, BARIS(nama)).find_element(By.CSS_SELECTOR, "button.verification-review-button"))
    return tunggu(d, MODAL)


def centang_semua(d):
    for kotak in d.find_elements(*CHECKBOX_CHECKLIST):
        klik_el(d, kotak)


def isi_catatan(d, teks):
    isi_teks(d, CATATAN, teks)


def teks_error(d):
    return tunggu(d, ERROR_FORM).text.strip()


def setujui_semua_pending(d):
    klik(d, PILIH_SEMUA)
    klik(d, TOMBOL_BATCH)
    tunggu(d, (By.CSS_SELECTOR, "div[role='status']"))


# --------------------------------------------------------------------------
# Fixture
# --------------------------------------------------------------------------
@pytest.fixture(scope="module")
def driver():
    reset_data_verifikasi()          # mulai dari data seeder yang bersih
    d = buat_driver()
    login(d, ADMIN)
    yield d
    d.quit()
    try:
        reset_data_verifikasi()
    except Exception:
        pass


@pytest.fixture
def halaman(driver):
    """Halaman verifikasi tanpa mengatur ulang data (untuk kasus hanya-baca)."""
    buka_halaman(driver)
    return driver


@pytest.fixture
def halaman_segar(driver):
    """Untuk kasus yang mengubah status: data dikembalikan ke kondisi seeder SETELAH kasus selesai,
    sehingga kasus berikutnya selalu mulai dari data yang sama (termasuk bila kasus ini gagal)."""
    buka_halaman(driver)
    yield driver
    reset_data_verifikasi()


@pytest.fixture
def driver_lain():
    """Browser terpisah (tanpa sesi admin) untuk kasus hak akses."""
    d = buat_driver()
    yield d
    d.quit()


@pytest.fixture(autouse=True)
def screenshot_bukti(request):
    """Menyimpan screenshot otomatis setiap pengujian selesai sebagai bukti uji."""
    yield
    target_driver = None
    for arg_name in ["driver", "halaman", "halaman_segar", "driver_lain"]:
        if arg_name in request.node.funcargs:
            target_driver = request.node.funcargs[arg_name]
            break

    if target_driver:
        try:
            SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
            safe_name = "".join(c if c.isalnum() or c in "._-" else "_" for c in request.node.name)
            target_driver.save_screenshot(str(SCREENSHOT_DIR / f"test_admin_verifikasi_{safe_name}.png"))
        except Exception:
            pass


# ==========================================================================
# TS.VRF.001  Setujui verifikasi: checklist 4 butir (BVA)
# ==========================================================================
def test_VRF_001_001_mahasiswa_4_dari_4(halaman_segar):
    """TC.VRF.001.001 - BVA batas atas (4 dari 4 butir)."""
    d = halaman_segar
    menunggu, ktm = stat(d, "Menunggu Review"), stat(d, "KTM Terverifikasi")
    buka_modal(d, MHS_PENDING)
    centang_semua(d)
    klik(d, SETUJUI)
    tunggu(d, NOTIFIKASI("Dokumen berhasil diverifikasi."))
    WebDriverWait(d, TIMEOUT).until(EC.invisibility_of_element_located(MODAL))
    tunggu_hingga(d, lambda x: stat(x, "Menunggu Review") == menunggu - 1)
    assert stat(d, "KTM Terverifikasi") == ktm + 1
    assert d.find_elements(*BARIS(MHS_PENDING)) == []


def test_VRF_001_002_mahasiswa_3_dari_4(halaman_segar):
    """TC.VRF.001.002 - BVA batas atas - 1 (3 dari 4 butir)."""
    d = halaman_segar
    buka_modal(d, MHS_PENDING)
    for kotak in d.find_elements(*CHECKBOX_CHECKLIST)[:3]:
        klik_el(d, kotak)
    klik(d, SETUJUI)
    assert teks_error(d) == "Centang seluruh checklist sebelum menyetujui."
    assert d.find_element(*MODAL).is_displayed()
    assert d.find_elements(*NOTIFIKASI("berhasil")) == []


def test_VRF_001_003_merchant_4_dari_4(halaman_segar):
    """TC.VRF.001.003 - BVA batas atas pada pengajuan merchant."""
    d = halaman_segar
    merchant = stat(d, "Merchant Terverifikasi")
    buka_modal(d, MRC_PENDING)
    centang_semua(d)
    klik(d, SETUJUI)
    tunggu(d, NOTIFIKASI("Dokumen berhasil diverifikasi."))
    tunggu_hingga(d, lambda x: stat(x, "Merchant Terverifikasi") == merchant + 1)
    assert d.find_elements(*BARIS(MRC_PENDING)) == []


# ==========================================================================
# TS.VRF.002  Catatan keputusan (EP dan BVA panjang catatan)
# ==========================================================================
def test_VRF_002_001_revisi_catatan_terisi(halaman_segar):
    """TC.VRF.002.001 - EP kelas valid."""
    d = halaman_segar
    revisi = stat(d, "Revisi / Ditolak")
    buka_modal(d, MHS_PENDING)
    isi_catatan(d, CATATAN_REVISI)
    klik(d, MINTA_REVISI)
    tunggu(d, NOTIFIKASI("Permintaan revisi berhasil dikirim."))
    tunggu_hingga(d, lambda x: stat(x, "Revisi / Ditolak") == revisi + 1)
    pilih_status(d, "Perlu Revisi")
    assert "Perlu Revisi" in tunggu(d, BARIS(MHS_PENDING)).text


def test_VRF_002_002_tolak_catatan_0_karakter(halaman_segar):
    """TC.VRF.002.002 - BVA di bawah batas bawah (0 karakter)."""
    d = halaman_segar
    buka_modal(d, MHS_PENDING)
    klik(d, TOLAK)
    assert teks_error(d) == "Alasan penolakan wajib diisi."
    assert d.find_element(*MODAL).is_displayed()


def test_VRF_002_003_tolak_catatan_1_karakter(halaman_segar):
    """TC.VRF.002.003 - BVA batas bawah (1 karakter)."""
    d = halaman_segar
    buka_modal(d, MHS_PENDING)
    isi_catatan(d, "x")
    klik(d, TOLAK)
    tunggu(d, NOTIFIKASI("Permohonan berhasil ditolak."))
    pilih_status(d, "Ditolak")
    assert "Ditolak" in tunggu(d, BARIS(MHS_PENDING)).text


# ==========================================================================
# TS.VRF.003  Setuju massal: jumlah pengajuan dipilih (BVA)
# ==========================================================================
def test_VRF_003_001_setuju_massal_0_dipilih(halaman):
    """TC.VRF.003.001 - BVA di bawah batas bawah."""
    tombol = halaman.find_element(*TOMBOL_BATCH)
    assert tombol.text == "Setuju Semua (0)"
    assert not tombol.is_enabled()


def test_VRF_003_002_setuju_massal_1_dipilih(halaman_segar):
    """TC.VRF.003.002 - BVA batas bawah."""
    d = halaman_segar
    menunggu = stat(d, "Menunggu Review")
    klik_el(d, tunggu(d, BARIS(MHS_PENDING)).find_element(By.CSS_SELECTOR, "input[type='checkbox']"))
    tombol = d.find_element(*TOMBOL_BATCH)
    assert tombol.text == "Setuju Semua (1)" and tombol.is_enabled()
    klik_el(d, tombol)
    assert "disetujui" in tunggu(d, (By.CSS_SELECTOR, "div[role='status']")).text.lower()
    tunggu_hingga(d, lambda x: stat(x, "Menunggu Review") == menunggu - 1)
    assert d.find_elements(*BARIS(MHS_PENDING)) == []
    assert d.find_element(*TOMBOL_BATCH).text == "Setuju Semua (0)"


# ==========================================================================
# TS.VRF.004  Pencarian (EP)
# ==========================================================================
def test_VRF_004_001_cari_kata_ada(halaman):
    """TC.VRF.004.001 - EP kelas valid."""
    d = halaman
    isi_teks(d, KOLOM_CARI, "Audit Merchant")
    tunggu(d, BARIS(MRC_PENDING))
    tunggu_hingga(d, lambda x: x.find_elements(*BARIS(MHS_PENDING)) == [], "Baris mahasiswa masih tampil")


def test_VRF_004_002_cari_kata_tidak_ada(halaman):
    """TC.VRF.004.002 - EP kelas tidak valid."""
    d = halaman
    isi_teks(d, KOLOM_CARI, "zzzxxx123")
    tunggu_hingga(d, lambda x: x.find_element(*KOSONG).text.strip() == "Tidak ada pengajuan pada filter ini.")
    assert "Menampilkan 0 pengajuan" in d.find_element(*FOOTER_TABEL).text


# ==========================================================================
# TS.VRF.005  Negatif Checklist, Catatan Spasi, Read-Only & Keamanan Akses
# ==========================================================================
def test_VRF_005_001_setujui_mahasiswa_0_dari_4_checklist(halaman_segar):
    """TC.VRF.005.001 - Negatif: Setujui tanpa mencentang 1 pun checklist ditolak."""
    d = halaman_segar
    buka_modal(d, MHS_PENDING)
    klik(d, SETUJUI)
    assert teks_error(d) == "Centang seluruh checklist sebelum menyetujui."
    assert d.find_element(*MODAL).is_displayed()


def test_VRF_005_002_setujui_merchant_checklist_belum_lengkap(halaman_segar):
    """TC.VRF.005.002 - Negatif: Setujui merchant hanya 1 dari 4 checklist ditolak."""
    d = halaman_segar
    buka_modal(d, MRC_PENDING)
    klik_el(d, d.find_elements(*CHECKBOX_CHECKLIST)[0])
    klik(d, SETUJUI)
    assert teks_error(d) == "Centang seluruh checklist sebelum menyetujui."
    assert d.find_element(*MODAL).is_displayed()


def test_VRF_005_003_minta_revisi_tanpa_catatan_ditolak(halaman_segar):
    """TC.VRF.005.003 - Negatif: Minta revisi dengan catatan kosong ditolak."""
    d = halaman_segar
    buka_modal(d, MHS_PENDING)
    klik(d, MINTA_REVISI)
    assert teks_error(d) == "Catatan revisi wajib diisi."
    assert d.find_element(*MODAL).is_displayed()


def test_VRF_005_004_minta_revisi_hanya_spasi_ditolak(halaman_segar):
    """TC.VRF.005.004 - Negatif: Minta revisi hanya spasi ('   ') ditolak."""
    d = halaman_segar
    buka_modal(d, MHS_PENDING)
    isi_catatan(d, "     ")
    klik(d, MINTA_REVISI)
    assert teks_error(d) == "Catatan revisi wajib diisi."
    assert d.find_element(*MODAL).is_displayed()


def test_VRF_005_005_tolak_merchant_tanpa_alasan_ditolak(halaman_segar):
    """TC.VRF.005.005 - Negatif: Tolak merchant tanpa mengisi alasan ditolak."""
    d = halaman_segar
    buka_modal(d, MRC_PENDING)
    klik(d, TOLAK)
    assert teks_error(d) == "Alasan penolakan wajib diisi."
    assert d.find_element(*MODAL).is_displayed()


def test_VRF_005_006_riwayat_terverifikasi_bersifat_readonly(halaman):
    """TC.VRF.005.006 - Pengajuan yang sudah diproses tidak punya tombol Setujui/Tolak."""
    d = halaman
    pilih_status(d, "Terverifikasi")
    buka_modal(d, MHS_APPROVED)
    assert "Permohonan sudah diproses" in d.find_element(*MODAL).text
    assert d.find_elements(*SETUJUI) == []
    assert d.find_elements(*TOLAK) == []


def test_VRF_005_007_akses_non_admin_dan_tanpa_login_ditolak():
    """TC.VRF.005.007 - Negatif Keamanan: Mahasiswa & tamu tanpa login tidak bisa membuka halaman admin."""
    d = buat_driver()
    try:
        # 1. Tanpa login -> dialihkan ke /login
        d.get(f"{BASE_URL}{PATH}")
        WebDriverWait(d, TIMEOUT).until(EC.url_contains("/login"))
        assert MHS_PENDING not in d.page_source

        # 2. Login sebagai mahasiswa -> tidak boleh melihat data verifikasi admin
        login(d, MAHASISWA)
        d.get(f"{BASE_URL}{PATH}")
        WebDriverWait(d, TIMEOUT).until(lambda x: not x.current_url.endswith(PATH))
        assert MHS_PENDING not in d.page_source
    finally:
        d.quit()


def test_VRF_005_008_api_admin_verifikasi_tanpa_token_ditolak():
    """TC.VRF.005.008 - Negatif Keamanan API: Endpoint admin & dokumen privat tanpa token ditolak 401/403."""
    for jalur in ["/api/v1/admin/verifications", "/api/v1/admin/verifications/student/1/document"]:
        if requests is not None:
            r = requests.get(f"{API_URL}{jalur}", headers={"Accept": "application/json"}, timeout=TIMEOUT)
            status_code = r.status_code
        else:
            req = urllib.request.Request(f"{API_URL}{jalur}", headers={"Accept": "application/json"})
            try:
                with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
                    status_code = resp.status
            except urllib.error.HTTPError as e:
                status_code = e.code
        assert status_code in (401, 403), f"{jalur} mengembalikan {status_code}"