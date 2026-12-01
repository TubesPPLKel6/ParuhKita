"""
Pengujian fungsional Selenium - ParuhKita (TUB-186: Komunitas & Berbagi Info Part-Time)
Halaman : http://localhost:5173/komunitas
Akun    :
    - Mahasiswa 1 : mahasiswa@paruhkita.test / password123
    - Mahasiswa 2 : nadia.komunitas@paruhkita.test / password123
    - Merchant    : merchant@paruhkita.test / password123

Prasyarat:
    pip install pytest selenium
    Backend Laravel (port 8000) dan Frontend Vite (port 5173) berjalan.
    Seeder CommunitySeeder sudah dijalankan.

Jalankan semua : pytest tests/test_komunitas.py -v
Satu kasus     : pytest tests/test_komunitas.py -v -k KOM_001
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
PATH = "/komunitas"
MAHASISWA = ("mahasiswa@paruhkita.test", "password123")
MAHASISWA_PEER = ("nadia.komunitas@paruhkita.test", "password123")
MERCHANT = ("merchant@paruhkita.test", "password123")
TIMEOUT = 15

SCREENSHOT_DIR = pathlib.Path(__file__).resolve().parent / "screenshots"

# --------------------------------------------------------------------------
# Selektor
# --------------------------------------------------------------------------
LOGIN_EMAIL = (By.CSS_SELECTOR, "input[type='email']")
LOGIN_PASSWORD = (By.CSS_SELECTOR, "input[type='password']")
LOGIN_SUBMIT = (By.CSS_SELECTOR, "button[type='submit']")

HEADING = (By.XPATH, "//h1[contains(., 'Komunitas & Ruang Berbagi Info Part-Time')]")
BTN_BUAT_KOMUNITAS = (By.XPATH, "//button[contains(., 'Buat Komunitas')]")
BTN_BAGIKAN_INFO = (By.XPATH, "//button[contains(., 'Bagikan Info')]")
INPUT_CARI_FEED = (By.CSS_SELECTOR, "input[placeholder*='Cari pengalaman kerja']")
DIALOG = (By.CSS_SELECTOR, "section[role='dialog']")
DIALOG_SUBMIT = (By.CSS_SELECTOR, "section[role='dialog'] button[type='submit']")

# Modal Komunitas
COM_NAME = (By.ID, "com-name")
COM_CATEGORY = (By.ID, "com-category")
COM_REGION = (By.ID, "com-region")
COM_DESC = (By.ID, "com-desc")
COM_RULES = (By.ID, "com-rules")

# Modal Postingan
POST_TOPIC = (By.ID, "post-topic")
POST_TITLE = (By.ID, "post-title")
POST_CONTENT = (By.ID, "post-content")
POST_URL = (By.ID, "post-url")

# Halaman Detail Komunitas
BTN_EDIT_KOMUNITAS = (By.XPATH, "//button[contains(., 'Edit Komunitas')]")
BTN_HAPUS_KOMUNITAS = (By.XPATH, "//button[normalize-space()='Hapus']")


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


def buka_komunitas(d):
    d.get(f"{BASE_URL}{PATH}")
    tunggu(d, HEADING)
    WebDriverWait(d, TIMEOUT, ignored_exceptions=(StaleElementReferenceException,)).until(
        lambda x: len(x.find_elements(By.TAG_NAME, "article")) > 0
        or "Belum ada postingan pada filter ini" in x.find_element(By.TAG_NAME, "body").text
    )


def kartu_postingan(judul):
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
    buka_komunitas(driver)
    return driver


@pytest.fixture
def driver_lain(request):
    d = buat_driver()
    yield d
    try:
        SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
        safe = re.sub(r"[^A-Za-z0-9_.-]+", "_", f"test_komunitas_{request.node.name}")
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
            safe = re.sub(r"[^A-Za-z0-9_.-]+", "_", f"test_komunitas_{request.node.name}")
            target.save_screenshot(str(SCREENSHOT_DIR / f"{safe}.png"))
        except Exception:
            pass


# ==========================================================================
# TC.KOM.001  Tampilan halaman komunitas, daftar komunitas & feed tampil
# ==========================================================================
def test_KOM_001_tampilan_awal_komunitas_dan_feed(halaman):
    """Memastikan halaman memuat daftar komunitas dan postingan dari database."""
    d = halaman
    body = d.find_element(By.TAG_NAME, "body").text.lower()
    assert "komunitas saya" in body
    assert "jelajah komunitas" in body
    assert "komunitas barista & f&b mahasiswa indonesia" in body
    assert len(d.find_elements(By.TAG_NAME, "article")) >= 1


# ==========================================================================
# TC.KOM.002  CRUD Komunitas: Buat -> Buka Detail -> Edit -> Hapus (EP: Valid)
# ==========================================================================
def test_KOM_002_crud_komunitas_lengkap(halaman):
    """Mahasiswa dapat membuat, mengedit, dan menghapus komunitas miliknya sendiri."""
    d = halaman
    suffix = str(int(time.time()))
    nama_awal = f"Komunitas Selenium Part-Time {suffix}"
    nama_edit = f"Komunitas Selenium Nusantara {suffix}"

    # 1. Buat Komunitas
    klik(d, BTN_BUAT_KOMUNITAS)
    tunggu(d, DIALOG)
    isi(d, d.find_element(*COM_NAME), nama_awal)
    Select(d.find_element(*COM_CATEGORY)).select_by_visible_text("Event & Kampus")
    isi(d, d.find_element(*COM_REGION), "Bandung")
    isi(d, d.find_element(*COM_DESC), "Komunitas uji otomatis Selenium untuk berbagi info part-time.")
    isi(d, d.find_element(*COM_RULES), "1. Gunakan bahasa sopan.\n2. Tanpa spam.")
    klik(d, DIALOG_SUBMIT)

    WebDriverWait(d, TIMEOUT).until(EC.invisibility_of_element_located(DIALOG))
    link_com = tunggu(d, (By.XPATH, f"//a[contains(normalize-space(), '{nama_awal}')]"))
    klik_elemen(d, link_com)

    # 2. Pastikan masuk halaman detail sebagai Pengelola Komunitas
    WebDriverWait(d, TIMEOUT).until(EC.url_contains("/komunitas/"))
    tunggu(d, (By.XPATH, f"//h1[contains(., '{nama_awal}')]"))
    assert "Pengelola Komunitas" in d.find_element(By.TAG_NAME, "body").text

    # 3. Edit Komunitas
    klik(d, BTN_EDIT_KOMUNITAS)
    tunggu(d, DIALOG)
    isi(d, d.find_element(*COM_NAME), nama_edit)
    klik(d, DIALOG_SUBMIT)

    WebDriverWait(d, TIMEOUT).until(EC.invisibility_of_element_located(DIALOG))
    tunggu(d, (By.XPATH, f"//h1[contains(., '{nama_edit}')]"))

    # 4. Hapus Komunitas
    d.execute_script("window.confirm = () => true;")
    klik(d, BTN_HAPUS_KOMUNITAS)
    WebDriverWait(d, TIMEOUT).until(lambda x: x.current_url.endswith("/komunitas"))


# ==========================================================================
# TC.KOM.003  Bagikan Info Part-Time, Like, Komentar, lalu Hapus Postingan
# ==========================================================================
def test_KOM_003_bagikan_info_like_komentar_dan_hapus(halaman):
    """Mahasiswa dapat berbagi info part-time, like, berkomentar, dan menghapus postingannya."""
    d = halaman
    suffix = str(int(time.time()))
    judul_post = f"Info Part-Time Selenium {suffix}"
    isi_komentar = f"Komentar uji otomatis {suffix}"

    # 1. Buat Postingan Baru
    klik(d, BTN_BAGIKAN_INFO)
    tunggu(d, DIALOG)
    Select(d.find_element(*POST_TOPIC)).select_by_visible_text("Info Lowongan dari Teman")
    isi(d, d.find_element(*POST_TITLE), judul_post)
    isi(d, d.find_element(*POST_CONTENT), "Dibutuhkan mahasiswa part-time akhir pekan area kampus, shift fleksibel.")
    isi(d, d.find_element(*POST_URL), "https://example.com/info-part-time")
    klik(d, DIALOG_SUBMIT)

    WebDriverWait(d, TIMEOUT).until(EC.invisibility_of_element_located(DIALOG))
    card = tunggu(d, kartu_postingan(judul_post))

    # 2. Like Postingan (0 -> 1)
    klik_elemen(d, card.find_element(By.XPATH, ".//button[contains(., 'Suka')]"))
    WebDriverWait(d, TIMEOUT).until(
        lambda x: "1 Suka" in x.find_element(*kartu_postingan(judul_post)).text
    )

    # 3. Buka Panel Komentar & Kirim Komentar (pastikan jumlah tepat 1, bukan double-count)
    card = d.find_element(*kartu_postingan(judul_post))
    klik_elemen(d, card.find_element(By.XPATH, ".//button[contains(., 'Komentar')]"))

    kom_input = WebDriverWait(d, TIMEOUT).until(
        lambda x: x.find_element(*kartu_postingan(judul_post)).find_element(
            By.CSS_SELECTOR, "input[placeholder='Tulis komentar atau jawabanmu...']"
        )
    )
    isi(d, kom_input, isi_komentar)
    klik_elemen(
        d,
        d.find_element(*kartu_postingan(judul_post)).find_element(
            By.XPATH, ".//form//button[@type='submit'][contains(., 'Kirim')]"
        ),
    )

    WebDriverWait(d, TIMEOUT).until(
        lambda x: isi_komentar in x.find_element(*kartu_postingan(judul_post)).text
    )
    assert "1 Komentar" in d.find_element(*kartu_postingan(judul_post)).text

    # 4. Hapus Postingan Uji (cleanup)
    d.execute_script("window.confirm = () => true;")
    klik_elemen(
        d,
        d.find_element(*kartu_postingan(judul_post)).find_element(
            By.CSS_SELECTOR, "button[aria-label='Hapus postingan']"
        ),
    )
    WebDriverWait(d, TIMEOUT).until(
        lambda x: len(x.find_elements(*kartu_postingan(judul_post))) == 0
    )


# ==========================================================================
# TC.KOM.004  Filter topik & pencarian postingan (EP: Valid & Empty)
# ==========================================================================
def test_KOM_004_filter_topik_dan_pencarian(halaman):
    """Filter topik 'Tips Wawancara & CV' menampilkan postingan sesuai topik."""
    d = halaman
    klik(d, (By.XPATH, "//aside//button[normalize-space()='Tips Wawancara & CV']"))
    WebDriverWait(d, TIMEOUT, ignored_exceptions=(StaleElementReferenceException,)).until(
        lambda x: (
            len(x.find_elements(By.TAG_NAME, "article")) >= 1
            and all("Tips Wawancara & CV" in card.text for card in x.find_elements(By.TAG_NAME, "article"))
        )
    )

    # Pencarian tidak ada hasil
    isi(d, d.find_element(*INPUT_CARI_FEED), "zzz-diskusi-tidak-ada-999")
    WebDriverWait(d, TIMEOUT, ignored_exceptions=(StaleElementReferenceException,)).until(
        lambda x: "Belum ada postingan pada filter ini" in x.find_element(By.TAG_NAME, "body").text
    )


# ==========================================================================
# TC.KOM.005  Validasi form komunitas kosong ditolak (EP: Invalid)
# ==========================================================================
def test_KOM_005_validasi_form_komunitas_kosong_ditolak(halaman):
    """Submit modal buat komunitas dengan nama kosong ditolak validasi HTML5."""
    d = halaman
    klik(d, BTN_BUAT_KOMUNITAS)
    tunggu(d, DIALOG)
    name_el = d.find_element(*COM_NAME)
    klik(d, DIALOG_SUBMIT)

    assert d.execute_script("return arguments[0].validity.valueMissing;", name_el) is True
    assert d.find_element(*DIALOG).is_displayed()


# ==========================================================================
# TC.KOM.006  Hak akses: Merchant dialihkan saat mengakses /komunitas
# ==========================================================================
def test_KOM_006_merchant_tidak_dapat_akses_komunitas(driver_lain):
    """Akun merchant tidak boleh bisa membuka halaman komunitas mahasiswa."""
    login(driver_lain, MERCHANT)
    driver_lain.get(f"{BASE_URL}{PATH}")
    WebDriverWait(driver_lain, TIMEOUT).until(lambda x: not x.current_url.endswith(PATH))
    assert "/merchant/" in driver_lain.current_url


# ==========================================================================
# TC.KOM.007  Negatif BVA: Nama komunitas < 3 karakter ditolak
# ==========================================================================
def test_KOM_007_nama_komunitas_terlalu_pendek_ditolak(halaman):
    """BVA batas bawah - 1: nama komunitas 2 karakter (min 3) harus ditolak."""
    d = halaman
    klik(d, BTN_BUAT_KOMUNITAS)
    tunggu(d, DIALOG)
    name_el = isi(d, d.find_element(*COM_NAME), "AB")
    isi(d, d.find_element(*COM_DESC), "Deskripsi komunitas yang cukup panjang untuk pengujian.")
    klik(d, DIALOG_SUBMIT)

    assert d.execute_script("return arguments[0].validity.tooShort;", name_el) is True
    assert d.find_element(*DIALOG).is_displayed()


# ==========================================================================
# TC.KOM.008  Negatif BVA: Deskripsi komunitas < 10 karakter ditolak
# ==========================================================================
def test_KOM_008_deskripsi_komunitas_terlalu_pendek_ditolak(halaman):
    """BVA batas bawah: deskripsi komunitas hanya 5 karakter (min 10) harus ditolak."""
    d = halaman
    klik(d, BTN_BUAT_KOMUNITAS)
    tunggu(d, DIALOG)
    isi(d, d.find_element(*COM_NAME), "Komunitas Valid")
    desc_el = isi(d, d.find_element(*COM_DESC), "12345")
    klik(d, DIALOG_SUBMIT)

    assert d.execute_script("return arguments[0].validity.tooShort;", desc_el) is True
    assert d.find_element(*DIALOG).is_displayed()


# ==========================================================================
# TC.KOM.009  Negatif: Postingan tanpa judul ditolak (EP: Invalid)
# ==========================================================================
def test_KOM_009_postingan_tanpa_judul_ditolak(halaman):
    """Submit modal Bagikan Info dengan judul kosong ditolak validasi required."""
    d = halaman
    klik(d, BTN_BAGIKAN_INFO)
    tunggu(d, DIALOG)
    title_el = d.find_element(*POST_TITLE)
    isi(d, d.find_element(*POST_CONTENT), "Isi postingan lengkap tanpa judul.")
    klik(d, DIALOG_SUBMIT)

    assert d.execute_script("return arguments[0].validity.valueMissing;", title_el) is True
    assert d.find_element(*DIALOG).is_displayed()


# ==========================================================================
# TC.KOM.010  Negatif BVA: Isi postingan < 10 karakter ditolak
# ==========================================================================
def test_KOM_010_isi_postingan_terlalu_pendek_ditolak(halaman):
    """BVA batas bawah: isi postingan hanya 5 karakter (min 10) harus ditolak."""
    d = halaman
    klik(d, BTN_BAGIKAN_INFO)
    tunggu(d, DIALOG)
    isi(d, d.find_element(*POST_TITLE), "Judul Postingan Valid")
    content_el = isi(d, d.find_element(*POST_CONTENT), "Halo!")
    klik(d, DIALOG_SUBMIT)

    assert d.execute_script("return arguments[0].validity.tooShort;", content_el) is True
    assert d.find_element(*DIALOG).is_displayed()


# ==========================================================================
# TC.KOM.011  Negatif: Format URL referensi postingan tidak valid ditolak
# ==========================================================================
def test_KOM_011_url_referensi_postingan_tidak_valid_ditolak(halaman):
    """Tautan referensi postingan yang bukan URL valid ditolak (typeMismatch)."""
    d = halaman
    klik(d, BTN_BAGIKAN_INFO)
    tunggu(d, DIALOG)
    isi(d, d.find_element(*POST_TITLE), "Postingan URL Salah")
    isi(d, d.find_element(*POST_CONTENT), "Isi postingan cukup panjang untuk menguji validasi URL.")
    url_el = isi(d, d.find_element(*POST_URL), "bukan-link-valid")
    klik(d, DIALOG_SUBMIT)

    assert d.execute_script("return arguments[0].validity.typeMismatch;", url_el) is True
    assert d.find_element(*DIALOG).is_displayed()


# ==========================================================================
# TC.KOM.012  Negatif: Komentar hanya spasi tidak bisa dikirim (tombol disabled)
# ==========================================================================
def test_KOM_012_komentar_spasi_kosong_tidak_dapat_dikirim(halaman):
    """Tombol Kirim komentar harus tetap disabled bila input kosong atau hanya spasi."""
    d = halaman
    first_card = tunggu(d, (By.TAG_NAME, "article"))
    klik_elemen(d, first_card.find_element(By.XPATH, ".//button[contains(., 'Komentar')]"))

    kom_input = WebDriverWait(d, TIMEOUT).until(
        lambda x: x.find_element(By.TAG_NAME, "article").find_element(
            By.CSS_SELECTOR, "input[placeholder='Tulis komentar atau jawabanmu...']"
        )
    )
    isi(d, kom_input, "     ")
    kirim_btn = d.find_element(By.TAG_NAME, "article").find_element(
        By.XPATH, ".//form//button[@type='submit'][contains(., 'Kirim')]"
    )
    assert not kirim_btn.is_enabled(), "Tombol Kirim seharusnya nonaktif untuk komentar spasi saja."


# ==========================================================================
# TC.KOM.013  Negatif Otorisasi: Non-owner tidak melihat tombol kelola komunitas
# ==========================================================================
def test_KOM_013_non_owner_tidak_melihat_tombol_edit_dan_hapus_komunitas(driver_lain):
    """Nadia (member biasa) membuka komunitas milik Budi tidak boleh melihat tombol Edit/Hapus."""
    login(driver_lain, MAHASISWA_PEER)
    buka_komunitas(driver_lain)

    link_barista = tunggu(
        driver_lain,
        (By.XPATH, "//a[contains(normalize-space(), 'Komunitas Barista & F&B Mahasiswa Indonesia')]"),
    )
    klik_elemen(driver_lain, link_barista)

    WebDriverWait(driver_lain, TIMEOUT).until(EC.url_contains("/komunitas/"))
    tunggu(driver_lain, (By.XPATH, "//h1[contains(., 'Komunitas Barista')]"))

    assert driver_lain.find_elements(*BTN_EDIT_KOMUNITAS) == []
    assert driver_lain.find_elements(*BTN_HAPUS_KOMUNITAS) == []


# ==========================================================================
# TC.KOM.014  Negatif Keamanan: Akses /komunitas tanpa login dialihkan ke /login
# ==========================================================================
def test_KOM_014_akses_tanpa_login_dialihkan_ke_login(driver_lain):
    """Pengguna yang belum login harus dialihkan ke /login."""
    driver_lain.get(f"{BASE_URL}{PATH}")
    WebDriverWait(driver_lain, TIMEOUT).until(EC.url_contains("/login"))
    assert "Komunitas & Ruang Berbagi Info Part-Time" not in driver_lain.page_source


# ==========================================================================
# TC.KOM.015  Negatif Keamanan API: Endpoint komunitas tanpa token ditolak
# ==========================================================================
def test_KOM_015_api_komunitas_tanpa_token_ditolak():
    """Request langsung ke endpoint komunitas & postingan tanpa token harus ditolak 401/403."""
    for jalur in ["/api/v1/communities", "/api/v1/community-posts"]:
        req = urllib.request.Request(
            f"{API_URL}{jalur}",
            headers={"Accept": "application/json"},
        )
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
                status_code = resp.status
        except urllib.error.HTTPError as e:
            status_code = e.code
        assert status_code in (401, 403), f"{jalur} mengembalikan {status_code}"


# ==========================================================================
# TC.KOM.016  Visibilitas Publik vs Private & Komentar Khusus Anggota
# ==========================================================================
def test_KOM_016_non_anggota_hanya_lihat_publik_dan_tidak_bisa_komentar(halaman):
    """Non-anggota hanya melihat postingan publik, tidak melihat private, dan tidak bisa berkomentar."""
    d = halaman
    link_event = tunggu(
        d,
        (By.XPATH, "//a[contains(normalize-space(), 'Crew Event, EO & Bazar Kampus Nusantara')]"),
    )
    klik_elemen(d, link_event)
    WebDriverWait(d, TIMEOUT).until(EC.url_contains("/komunitas/"))
    tunggu(d, (By.XPATH, "//h1[contains(., 'Crew Event')]"))

    body = d.find_element(By.TAG_NAME, "body").text
    assert "Panduan Persiapan Menjadi Crew Event" in body
    assert "[Khusus Anggota] Info Cepat Crew Bazar" not in body

    # Buka panel komentar pada postingan publik -> form input tidak muncul, muncul pesan wajib gabung
    card = tunggu(d, kartu_postingan("Panduan Persiapan Menjadi Crew Event"))
    klik_elemen(d, card.find_element(By.XPATH, ".//button[contains(., 'Komentar')]"))

    WebDriverWait(d, TIMEOUT).until(
        lambda x: "Hanya anggota komunitas yang dapat mengirim komentar"
        in x.find_element(*kartu_postingan("Panduan Persiapan Menjadi Crew Event")).text
    )
    assert (
        d.find_element(*kartu_postingan("Panduan Persiapan Menjadi Crew Event")).find_elements(
            By.CSS_SELECTOR, "input[placeholder='Tulis komentar atau jawabanmu...']"
        )
        == []
    )
