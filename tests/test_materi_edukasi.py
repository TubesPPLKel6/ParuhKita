"""
Pengujian fungsional Selenium - ParuhKita (TUB-177: Materi Edukasi Kesiapan Kerja)
Halaman : http://localhost:5173/materi-edukasi
Akun    : mahasiswa@paruhkita.test / password123

Prasyarat:
    pip install pytest selenium
    Backend Laravel (port 8000) dan Frontend Vite (port 5173) berjalan.
    Seeder EducationMaterialSeeder sudah dijalankan.

Jalankan semua : pytest tests/test_materi_edukasi.py -v
Satu kasus     : pytest tests/test_materi_edukasi.py -v -k EDU_001
"""

import pathlib
import re
import time
import urllib.error
import urllib.request

import pytest
from selenium import webdriver
from selenium.common.exceptions import StaleElementReferenceException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

# --------------------------------------------------------------------------
# Konfigurasi
# --------------------------------------------------------------------------
BASE_URL = "http://localhost:5173"
API_URL = "http://127.0.0.1:8000"
PATH = "/materi-edukasi"
MAHASISWA = ("mahasiswa@paruhkita.test", "password123")
MERCHANT = ("merchant@paruhkita.test", "password123")
TIMEOUT = 15

SCREENSHOT_DIR = pathlib.Path(__file__).resolve().parent / "screenshots"

# --------------------------------------------------------------------------
# Selektor
# --------------------------------------------------------------------------
LOGIN_EMAIL = (By.CSS_SELECTOR, "input[type='email']")
LOGIN_PASSWORD = (By.CSS_SELECTOR, "input[type='password']")
LOGIN_SUBMIT = (By.CSS_SELECTOR, "button[type='submit']")

HEADING = (By.XPATH, "//h1[contains(., 'Pusat Materi Edukasi')]")
BTN_TAMBAH_MATERI = (By.XPATH, "//button[contains(., 'Tambah Materi Pribadi')]")
INPUT_CARI = (By.CSS_SELECTOR, "input[placeholder*='Cari judul materi']")
DIALOG = (By.CSS_SELECTOR, "section[role='dialog']")
TOAST = (By.CSS_SELECTOR, "div[role='status']")

# Form Modal Materi Pribadi
EDU_TITLE = (By.ID, "edu-title")
EDU_CATEGORY = (By.ID, "edu-category")
EDU_FORMAT = (By.ID, "edu-format")
EDU_LEVEL = (By.ID, "edu-level")
EDU_MINUTES = (By.ID, "edu-minutes")
EDU_SUMMARY = (By.ID, "edu-summary")
EDU_CONTENT = (By.ID, "edu-content")
EDU_URL = (By.ID, "edu-url")
DIALOG_SUBMIT = (By.CSS_SELECTOR, "section[role='dialog'] button[type='submit']")

# Detail Modal
DETAIL_TITLE = (By.ID, "education-detail-title")
PERSONAL_NOTE = (By.ID, "personal-note-input")
BTN_SIMPAN_CATATAN = (By.XPATH, "//section[@role='dialog']//button[contains(., 'Simpan Catatan')]")
BTN_TANDAI_SELESAI = (By.XPATH, "//section[@role='dialog']//button[contains(., 'Tandai Selesai')]")
BTN_TUTUP_DETAIL = (By.CSS_SELECTOR, "button[aria-label='Tutup detail materi']")


# --------------------------------------------------------------------------
# Fungsi Bantu
# --------------------------------------------------------------------------
def buat_driver():
    opsi = webdriver.ChromeOptions()
    opsi.add_argument("--disable-features=PasswordProtectionWarning")
    opsi.add_experimental_option(
        "prefs",
        {
            "credentials_enable_service": False,
            "profile.password_manager_enabled": False,
        },
    )
    d = webdriver.Chrome(options=opsi)
    d.maximize_window()
    return d


def isi(d, el, teks):
    """Isi input/textarea secara reliabel meski jendela Chrome tidak aktif/fokus."""
    d.execute_script(
        "arguments[0].scrollIntoView({block: 'center', inline: 'nearest'});"
        "const proto = arguments[0].tagName === 'TEXTAREA'"
        "  ? window.HTMLTextAreaElement.prototype"
        "  : window.HTMLInputElement.prototype;"
        "const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;"
        "setter.call(arguments[0], '');"
        "arguments[0].dispatchEvent(new Event('input', { bubbles: true }));"
        "arguments[0].focus();",
        el,
    )
    if teks:
        d.execute_cdp_cmd("Input.insertText", {"text": str(teks)})
    return el


def klik(d, lokasi):
    el = WebDriverWait(d, TIMEOUT).until(EC.presence_of_element_located(lokasi))
    d.execute_script(
        "arguments[0].scrollIntoView({block: 'center', inline: 'nearest'});"
        "arguments[0].click();",
        el,
    )
    return el


def klik_elemen(d, el):
    d.execute_script(
        "arguments[0].scrollIntoView({block: 'center', inline: 'nearest'});"
        "arguments[0].click();",
        el,
    )
    return el


def login(d, akun):
    d.get(f"{BASE_URL}/login")
    email_el = WebDriverWait(d, TIMEOUT).until(EC.visibility_of_element_located(LOGIN_EMAIL))
    isi(d, email_el, akun[0])
    isi(d, d.find_element(*LOGIN_PASSWORD), akun[1])
    klik(d, LOGIN_SUBMIT)
    WebDriverWait(d, TIMEOUT).until(lambda x: "/login" not in x.current_url)


def tunggu(d, lokasi, batas=TIMEOUT):
    return WebDriverWait(d, batas).until(EC.visibility_of_element_located(lokasi))


def buka_materi_edukasi(d):
    d.get(f"{BASE_URL}{PATH}")
    tunggu(d, HEADING)
    WebDriverWait(d, TIMEOUT, ignored_exceptions=(StaleElementReferenceException,)).until(
        lambda x: len(x.find_elements(By.TAG_NAME, "article")) > 0
        or "Belum ada materi pada filter ini" in x.find_element(By.TAG_NAME, "body").text
    )


def kartu_materi_dengan_judul(judul):
    return (By.XPATH, f"//article[.//h3[contains(normalize-space(), '{judul}')]]")


# --------------------------------------------------------------------------
# Fixtures
# --------------------------------------------------------------------------
@pytest.fixture(scope="module")
def driver():
    d = buat_driver()
    login(d, MAHASISWA)
    yield d
    d.quit()


@pytest.fixture
def halaman(driver):
    buka_materi_edukasi(driver)
    return driver


@pytest.fixture
def driver_lain(request):
    d = buat_driver()
    yield d
    try:
        SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
        safe = re.sub(r"[^A-Za-z0-9_.-]+", "_", f"test_materi_edukasi_{request.node.name}")
        d.save_screenshot(str(SCREENSHOT_DIR / f"{safe}.png"))
    except Exception:
        pass
    d.quit()


@pytest.fixture(autouse=True)
def screenshot_bukti(request):
    yield
    if "driver_lain" in request.node.funcargs:
        return
    target = None
    for name in ["halaman", "driver"]:
        if name in request.node.funcargs:
            target = request.node.funcargs[name]
            break
    if target:
        try:
            SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
            safe = re.sub(r"[^A-Za-z0-9_.-]+", "_", f"test_materi_edukasi_{request.node.name}")
            target.save_screenshot(str(SCREENSHOT_DIR / f"{safe}.png"))
        except Exception:
            pass


# ==========================================================================
# TC.EDU.001  Tampilan katalog & 5 kategori wajib tampil (EP: Valid)
# ==========================================================================
def test_EDU_001_tampilan_katalog_dan_lima_kategori(halaman):
    """Memastikan halaman memuat materi resmi dan seluruh 5 kategori wajib tampil."""
    d = halaman
    body = d.find_element(By.TAG_NAME, "body").text
    for kategori in [
        "Pembuatan CV",
        "Pengembangan Portofolio",
        "Wawancara Kerja",
        "Komunikasi Profesional",
        "Hak Pekerja",
    ]:
        assert kategori in body, f"Kategori '{kategori}' tidak ditemukan di halaman."

    kartu = d.find_elements(By.TAG_NAME, "article")
    assert len(kartu) >= 10, f"Minimal 10 materi resmi harus tampil, ditemukan {len(kartu)}."


# ==========================================================================
# TC.EDU.002  Filter kategori Hak Pekerja & pencarian judul (EP: Valid)
# ==========================================================================
def test_EDU_002_filter_kategori_dan_pencarian(halaman):
    """Memilih tab 'Hak Pekerja' hanya menampilkan materi kategori Hak Pekerja."""
    d = halaman
    klik(d, (By.XPATH, "//button[contains(., 'Hak Pekerja')]"))

    WebDriverWait(d, TIMEOUT, ignored_exceptions=(StaleElementReferenceException,)).until(
        lambda x: (
            len(x.find_elements(By.TAG_NAME, "article")) >= 2
            and all("Hak Pekerja" in c.text for c in x.find_elements(By.TAG_NAME, "article"))
        )
    )

    # Uji pencarian tanpa hasil
    isi(d, d.find_element(*INPUT_CARI), "zzz-tidak-ada-materi-999")
    WebDriverWait(d, TIMEOUT, ignored_exceptions=(StaleElementReferenceException,)).until(
        lambda x: "Belum ada materi pada filter ini" in x.find_element(By.TAG_NAME, "body").text
    )


# ==========================================================================
# TC.EDU.003  Baca detail materi, simpan catatan pribadi & tandai selesai
# ==========================================================================
def test_EDU_003_detail_materi_catatan_dan_tandai_selesai(halaman):
    """Membuka detail materi resmi, menulis catatan pribadi, dan menandai selesai."""
    d = halaman
    judul_target = "Struktur CV ATS-Friendly untuk Mahasiswa Tanpa Pengalaman"
    card = tunggu(d, kartu_materi_dengan_judul(judul_target))
    klik_elemen(d, card.find_element(By.XPATH, ".//button[contains(., 'Pelajari')]"))

    tunggu(d, DETAIL_TITLE)
    assert judul_target in d.find_element(*DETAIL_TITLE).text

    catatan_unik = f"Catatan Selenium TUB-177 ({int(time.time())})"
    isi(d, tunggu(d, PERSONAL_NOTE), catatan_unik)
    klik(d, BTN_SIMPAN_CATATAN)
    tunggu(d, TOAST)

    # Tunggu sampai busy=false lalu klik Tandai Selesai bila belum berstatus Selesai
    selesai_btns = d.find_elements(*BTN_TANDAI_SELESAI)
    if selesai_btns:
        WebDriverWait(d, TIMEOUT).until(
            lambda x: x.find_element(*BTN_TANDAI_SELESAI).is_enabled()
        )
        klik(d, BTN_TANDAI_SELESAI)
        WebDriverWait(d, TIMEOUT).until(
            lambda x: "Pelajari Ulang" in x.find_element(*DIALOG).text
        )

    klik(d, BTN_TUTUP_DETAIL)
    WebDriverWait(d, TIMEOUT).until(EC.invisibility_of_element_located(DIALOG))

    buka_materi_edukasi(d)
    card_after = tunggu(d, kartu_materi_dengan_judul(judul_target))
    assert "Selesai" in card_after.text
    assert "Ada catatan" in card_after.text


# ==========================================================================
# TC.EDU.004  CRUD Materi Pribadi: Tambah -> Edit -> Hapus (EP: Valid)
# ==========================================================================
def test_EDU_004_crud_materi_pribadi_lengkap(halaman):
    """Mahasiswa dapat menambah, mengedit, dan menghapus materi edukasi pribadi."""
    d = halaman
    suffix = str(int(time.time()))
    judul_awal = f"Selenium Materi Wawancara {suffix}"
    judul_edit = f"Selenium Materi Wawancara Revisi {suffix}"

    # 1. Tambah Materi Pribadi
    klik(d, BTN_TAMBAH_MATERI)
    tunggu(d, DIALOG)
    isi(d, d.find_element(*EDU_TITLE), judul_awal)
    Select(d.find_element(*EDU_CATEGORY)).select_by_value("wawancara")
    Select(d.find_element(*EDU_FORMAT)).select_by_value("checklist")
    isi(d, d.find_element(*EDU_SUMMARY), "Ringkasan latihan wawancara otomatis Selenium.")
    isi(d, d.find_element(*EDU_CONTENT), "1. Siapkan jadwal kuliah.\n2. Latih metode STAR.")
    isi(d, d.find_element(*EDU_URL), "https://example.com/wawancara")
    klik(d, DIALOG_SUBMIT)

    WebDriverWait(d, TIMEOUT).until(EC.invisibility_of_element_located(DIALOG))
    card = tunggu(d, kartu_materi_dengan_judul(judul_awal))
    assert "Pribadi" in card.text

    # 2. Edit Materi Pribadi
    edit_btn = card.find_element(By.CSS_SELECTOR, f"button[aria-label='Edit {judul_awal}']")
    klik_elemen(d, edit_btn)

    tunggu(d, DIALOG)
    isi(d, d.find_element(*EDU_TITLE), judul_edit)
    klik(d, DIALOG_SUBMIT)

    WebDriverWait(d, TIMEOUT).until(EC.invisibility_of_element_located(DIALOG))
    card_edited = tunggu(d, kartu_materi_dengan_judul(judul_edit))

    # 3. Hapus Materi Pribadi
    d.execute_script("window.confirm = () => true;")
    del_btn = card_edited.find_element(By.CSS_SELECTOR, f"button[aria-label='Hapus {judul_edit}']")
    klik_elemen(d, del_btn)

    WebDriverWait(d, TIMEOUT).until(
        lambda x: len(x.find_elements(*kartu_materi_dengan_judul(judul_edit))) == 0
    )


# ==========================================================================
# TC.EDU.005  Validasi form materi pribadi kosong ditolak (EP: Invalid)
# ==========================================================================
def test_EDU_005_validasi_form_kosong_ditolak(halaman):
    """Submit form tambah materi pribadi dengan judul kosong ditolak validasi HTML5."""
    d = halaman
    klik(d, BTN_TAMBAH_MATERI)
    tunggu(d, DIALOG)
    title_el = d.find_element(*EDU_TITLE)
    klik(d, DIALOG_SUBMIT)

    assert d.execute_script("return arguments[0].validity.valueMissing;", title_el) is True
    assert d.find_element(*DIALOG).is_displayed()


# ==========================================================================
# TC.EDU.006  Materi resmi tidak menampilkan tombol Edit/Hapus (Proteksi)
# ==========================================================================
def test_EDU_006_materi_resmi_tidak_dapat_diedit_atau_dihapus(halaman):
    """Kartu materi resmi ParuhKita Academy tidak boleh punya tombol Edit maupun Hapus."""
    d = halaman
    judul_resmi = "Struktur CV ATS-Friendly untuk Mahasiswa Tanpa Pengalaman"
    card = tunggu(d, kartu_materi_dengan_judul(judul_resmi))
    assert "Resmi" in card.text
    assert card.find_elements(By.CSS_SELECTOR, "button[aria-label^='Edit ']") == []
    assert card.find_elements(By.CSS_SELECTOR, "button[aria-label^='Hapus ']") == []


# ==========================================================================
# TC.EDU.007  Hak akses: Merchant dialihkan saat mengakses /materi-edukasi
# ==========================================================================
def test_EDU_007_merchant_tidak_dapat_akses_materi_edukasi(driver_lain):
    """Akun merchant tidak boleh bisa membuka halaman materi edukasi mahasiswa."""
    login(driver_lain, MERCHANT)
    driver_lain.get(f"{BASE_URL}{PATH}")
    WebDriverWait(driver_lain, TIMEOUT).until(lambda x: not x.current_url.endswith(PATH))
    assert "/merchant/" in driver_lain.current_url


# ==========================================================================
# TC.EDU.008  Negatif: Ringkasan singkat kosong ditolak (EP: Invalid)
# ==========================================================================
def test_EDU_008_ringkasan_kosong_ditolak(halaman):
    """Form tambah materi dengan judul terisi tapi ringkasan kosong harus ditolak."""
    d = halaman
    klik(d, BTN_TAMBAH_MATERI)
    tunggu(d, DIALOG)
    isi(d, d.find_element(*EDU_TITLE), "Materi Tanpa Ringkasan")
    summary_el = d.find_element(*EDU_SUMMARY)
    isi(d, d.find_element(*EDU_CONTENT), "Isi materi cukup lengkap untuk pengujian negatif.")
    klik(d, DIALOG_SUBMIT)

    assert d.execute_script("return arguments[0].validity.valueMissing;", summary_el) is True
    assert d.find_element(*DIALOG).is_displayed()


# ==========================================================================
# TC.EDU.009  Negatif: Isi / konten materi kosong ditolak (EP: Invalid)
# ==========================================================================
def test_EDU_009_konten_kosong_ditolak(halaman):
    """Form tambah materi dengan isi/konten kosong harus ditolak."""
    d = halaman
    klik(d, BTN_TAMBAH_MATERI)
    tunggu(d, DIALOG)
    isi(d, d.find_element(*EDU_TITLE), "Materi Tanpa Konten")
    isi(d, d.find_element(*EDU_SUMMARY), "Ringkasan singkat tersedia.")
    content_el = d.find_element(*EDU_CONTENT)
    klik(d, DIALOG_SUBMIT)

    assert d.execute_script("return arguments[0].validity.valueMissing;", content_el) is True
    assert d.find_element(*DIALOG).is_displayed()


# ==========================================================================
# TC.EDU.010  Negatif: Format URL referensi tidak valid ditolak (EP: Invalid)
# ==========================================================================
def test_EDU_010_format_url_tidak_valid_ditolak(halaman):
    """Input tautan referensi tanpa format URL valid ditolak validasi type='url'."""
    d = halaman
    klik(d, BTN_TAMBAH_MATERI)
    tunggu(d, DIALOG)
    isi(d, d.find_element(*EDU_TITLE), "Materi URL Tidak Valid")
    isi(d, d.find_element(*EDU_SUMMARY), "Ringkasan uji format URL.")
    isi(d, d.find_element(*EDU_CONTENT), "Konten uji format URL tidak valid.")
    url_el = isi(d, d.find_element(*EDU_URL), "bukan-format-url")
    klik(d, DIALOG_SUBMIT)

    assert d.execute_script("return arguments[0].validity.typeMismatch;", url_el) is True
    assert d.find_element(*DIALOG).is_displayed()


# ==========================================================================
# TC.EDU.011  Negatif BVA: Estimasi menit 0 (< batas bawah 1) ditolak
# ==========================================================================
def test_EDU_011_estimasi_menit_nol_ditolak(halaman):
    """BVA batas bawah - 1: estimasi menit 0 ditolak (rangeUnderflow)."""
    d = halaman
    klik(d, BTN_TAMBAH_MATERI)
    tunggu(d, DIALOG)
    isi(d, d.find_element(*EDU_TITLE), "Materi Menit Nol")
    isi(d, d.find_element(*EDU_SUMMARY), "Ringkasan uji batas bawah menit.")
    isi(d, d.find_element(*EDU_CONTENT), "Konten uji batas bawah menit.")
    min_el = isi(d, d.find_element(*EDU_MINUTES), "0")
    klik(d, DIALOG_SUBMIT)

    assert d.execute_script("return arguments[0].validity.rangeUnderflow;", min_el) is True
    assert d.find_element(*DIALOG).is_displayed()


# ==========================================================================
# TC.EDU.012  Negatif BVA: Estimasi menit 181 (> batas atas 180) ditolak
# ==========================================================================
def test_EDU_012_estimasi_menit_melebihi_batas_ditolak(halaman):
    """BVA batas atas + 1: estimasi menit 181 ditolak (rangeOverflow)."""
    d = halaman
    klik(d, BTN_TAMBAH_MATERI)
    tunggu(d, DIALOG)
    isi(d, d.find_element(*EDU_TITLE), "Materi Menit 181")
    isi(d, d.find_element(*EDU_SUMMARY), "Ringkasan uji batas atas menit.")
    isi(d, d.find_element(*EDU_CONTENT), "Konten uji batas atas menit.")
    min_el = isi(d, d.find_element(*EDU_MINUTES), "181")
    klik(d, DIALOG_SUBMIT)

    assert d.execute_script("return arguments[0].validity.rangeOverflow;", min_el) is True
    assert d.find_element(*DIALOG).is_displayed()


# ==========================================================================
# TC.EDU.013  Negatif BVA: Catatan pribadi > 1000 karakter terpotong di 1000
# ==========================================================================
def test_EDU_013_catatan_pribadi_melebihi_1000_karakter_dipotong(halaman):
    """BVA panjang teks: mengetik 1005 karakter ke catatan pribadi hanya menerima 1000."""
    d = halaman
    judul_target = "Struktur CV ATS-Friendly untuk Mahasiswa Tanpa Pengalaman"
    card = tunggu(d, kartu_materi_dengan_judul(judul_target))
    klik_elemen(d, card.find_element(By.XPATH, ".//button[contains(., 'Pelajari')]"))

    note_field = tunggu(d, PERSONAL_NOTE)
    isi(d, note_field, "A" * 1000 + "BBBBB")

    nilai_akhir = note_field.get_attribute("value")
    assert len(nilai_akhir) == 1000, f"Panjang catatan seharusnya 1000, bukan {len(nilai_akhir)}"
    assert "B" not in nilai_akhir
    assert "1000/1000 karakter" in d.find_element(*DIALOG).text


# ==========================================================================
# TC.EDU.014  Negatif Keamanan: Akses /materi-edukasi tanpa login ditolak
# ==========================================================================
def test_EDU_014_akses_tanpa_login_dialihkan_ke_login(driver_lain):
    """Pengguna yang belum login harus dialihkan ke halaman /login."""
    driver_lain.get(f"{BASE_URL}{PATH}")
    WebDriverWait(driver_lain, TIMEOUT).until(EC.url_contains("/login"))
    assert "Pusat Materi Edukasi" not in driver_lain.page_source


# ==========================================================================
# TC.EDU.015  Negatif Keamanan API: Endpoint tanpa token ditolak (401/403)
# ==========================================================================
def test_EDU_015_api_materi_edukasi_tanpa_token_ditolak():
    """Request langsung ke REST API tanpa Bearer token harus ditolak 401/403."""
    req = urllib.request.Request(
        f"{API_URL}/api/v1/education-materials",
        headers={"Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            status_code = resp.status
    except urllib.error.HTTPError as e:
        status_code = e.code

    assert status_code in (401, 403), f"Expected 401/403, got {status_code}"
