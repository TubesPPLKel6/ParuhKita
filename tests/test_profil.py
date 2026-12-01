"""
Pengujian fungsional Selenium - ParuhKita (TUB-3: Pengelolaan Profil Mahasiswa)
Fitur   : halaman Profil Mahasiswa  ->  http://localhost:5173/profil
Akun uji: mahasiswa@paruhkita.test / password123

Persiapan (sekali saja):
    python -m venv .venv
    .venv\\Scripts\\activate            # macOS/Linux: source .venv/bin/activate
    pip install pytest selenium

Sebelum menjalankan, pastikan backend (php artisan serve) dan frontend (npm run dev) hidup.

Jalankan semua kasus   : pytest test_profil.py -v
Jalankan satu kasus    : pytest test_profil.py -v -k TC02      (untuk TC-03/TC-04: -k TC-03)
"""

import os
import re
import urllib.error
import urllib.request

import pytest
from selenium import webdriver
from selenium.common.exceptions import TimeoutException, WebDriverException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

# --------------------------------------------------------------------------
# Konfigurasi
# --------------------------------------------------------------------------
BASE_URL = "http://localhost:5173"
API_URL = "http://127.0.0.1:8000"
EMAIL = "mahasiswa@paruhkita.test"
PASSWORD = "password123"
TIMEOUT = 20

SCREENSHOT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "screenshots")

# --------------------------------------------------------------------------
# Selektor dikumpulkan di satu tempat. Bila developer menambahkan data-testid,
# cukup ubah bagian ini; kasus ujinya tidak perlu disentuh.
# --------------------------------------------------------------------------
LOGIN_EMAIL = (By.CSS_SELECTOR, "input[type='email']")
LOGIN_PASSWORD = (By.CSS_SELECTOR, "input[type='password']")
LOGIN_SUBMIT = (By.CSS_SELECTOR, "button[type='submit']")

BIO = (By.CSS_SELECTOR, "textarea[placeholder^='Ceritakan minat karier']")
BIO_COUNTER = (By.XPATH, "//label[normalize-space()='Bio / Ringkasan Tentang Saya']/following-sibling::span")
SIMPAN_PROFIL = (By.XPATH, "//button[@type='submit'][contains(., 'Simpan Semua Data Profil')]")
TAMBAH_PENGALAMAN = (By.XPATH, "//button[normalize-space()='Tambahkan ke Daftar']")
JUMLAH_PENGALAMAN = (By.XPATH, "//span[contains(., 'Pengalaman Tercatat')]")
TAMBAH_KARYA = (By.XPATH, "//button[normalize-space()='Tambahkan ke Portofolio']")
JUMLAH_KARYA = (By.XPATH, "//span[contains(., 'Karya Tercatat')]")
INPUT_SKILL = (By.CSS_SELECTOR, "input[placeholder^='Ketik skill baru']")
BTN_TAMBAH_SKILL = (By.XPATH, "//input[starts-with(@placeholder, 'Ketik skill baru')]/following-sibling::button")


def input_by_label(label):
    """Input yang berada tepat di bawah label yang diawali teks `label`."""
    return (By.XPATH, f"//label[starts-with(normalize-space(), '{label}')]/following-sibling::input")


def toast(teks):
    """Pesan toast (notifikasi melayang) yang mengandung `teks`."""
    return (By.XPATH, f"//p[contains(normalize-space(), '{teks}')]")


# --------------------------------------------------------------------------
# Screenshot otomatis setiap kasus uji (bukti pengujian)
# --------------------------------------------------------------------------
@pytest.fixture(autouse=True)
def screenshot_bukti(driver, request):
    """Simpan hasil akhir setiap kasus, baik lulus maupun gagal."""
    yield
    os.makedirs(SCREENSHOT_DIR, exist_ok=True)
    nama = re.sub(r"[^A-Za-z0-9_.-]+", "_", f"tests_test_profil.py_{request.node.name}")
    try:
        driver.save_screenshot(os.path.join(SCREENSHOT_DIR, nama + ".png"))
    except WebDriverException:
        pass


# --------------------------------------------------------------------------
# Fixture dan fungsi bantu
# --------------------------------------------------------------------------
@pytest.fixture(scope="module")
def driver():
    """Satu sesi Chrome untuk seluruh berkas; login dilakukan sekali."""
    opsi = webdriver.ChromeOptions()
    opsi.add_experimental_option("prefs", {
        "credentials_enable_service": False,
        "profile.password_manager_enabled": False,
    })
    d = webdriver.Chrome(options=opsi)
    d.maximize_window()

    d.get(f"{BASE_URL}/login")
    WebDriverWait(d, TIMEOUT).until(EC.visibility_of_element_located(LOGIN_EMAIL)).send_keys(EMAIL)
    d.find_element(*LOGIN_PASSWORD).send_keys(PASSWORD)
    d.find_element(*LOGIN_SUBMIT).click()
    WebDriverWait(d, TIMEOUT).until(EC.url_contains("/kesiapan-karier"))
    yield d
    d.quit()


@pytest.fixture
def profil(driver):
    """Buka halaman profil dalam keadaan segar dan tunggu datanya stabil."""
    driver.get(f"{BASE_URL}/profil")
    tunggu(driver, input_by_label("Nama Lengkap"))
    tunggu_profil_siap(driver)
    return driver


def tunggu(driver, lokasi, batas=TIMEOUT):
    return WebDriverWait(driver, batas).until(EC.visibility_of_element_located(lokasi))


def nilai(driver, lokasi):
    return driver.find_element(*lokasi).get_attribute("value")


def _snapshot_form(driver):
    """Ambil nilai semua field pada form utama sebagai penanda kesiapan data."""
    return driver.execute_script(
        "return JSON.stringify(Array.from("
        "document.querySelectorAll('main input, main textarea, main select')"
        ").map(function (el) { return el.value; }));"
    )


def tunggu_profil_siap(driver, batas=TIMEOUT):
    """
    Tunggu sampai seluruh nilai field berhenti berubah.

    Halaman profil memanggil GET /v1/profile saat mount. Pada mode development
    React StrictMode menjalankan effect dua kali, sehingga respons kedua bisa
    menimpa isi field yang sedang diketik. Dengan menunggu snapshot form stabil
    beberapa kali berturut-turut, pengujian baru mulai berinteraksi setelah
    seluruh request selesai.
    """
    wait = WebDriverWait(driver, batas, poll_frequency=0.2)
    status = {"snapshot": None, "sama": 0}

    def siap(d):
        sekarang = _snapshot_form(d)
        if sekarang == status["snapshot"]:
            status["sama"] += 1
        else:
            status["snapshot"] = sekarang
            status["sama"] = 0
        return status["sama"] >= 3

    wait.until(siap)


def _tunggu_nilai(driver, lokasi, target, batas=3):
    """Pastikan field benar-benar berisi `target` dan nilainya tidak langsung berubah."""
    status = {"sama": 0}

    def cocok(d):
        try:
            sekarang = (d.find_element(*lokasi).get_attribute("value") or "")
        except WebDriverException:
            return False
        status["sama"] = status["sama"] + 1 if sekarang == target else 0
        return status["sama"] >= 2

    WebDriverWait(driver, batas, poll_frequency=0.15).until(cocok)


def _fokus_dan_pilih(driver, el):
    """
    Pusatkan elemen di viewport lalu fokuskan dan pilih seluruh isinya.

    Catatan lingkungan: pada sesi Chrome tanpa window aktif, klik/keys nyata dari
    WebDriver diabaikan (elemen tidak pernah mendapat fokus) sehingga `send_keys`
    tidak mengubah nilai. Fokus lewat JavaScript + `Input.insertText` tetap
    menghasilkan event `input` sungguhan (React ikut ter-update) dan menghormati
    atribut `maxLength`.
    """
    driver.execute_script(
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


def isi(driver, lokasi, teks, nilai_diharapkan=None, percobaan=5):
    """
    Kosongkan field (pilih semua lalu timpa), ketik `teks`, lalu verifikasi
    hasilnya. Bila ditekan oleh respons fetch yang terlambat, ulangi.

    `nilai_diharapkan` dipakai untuk field ber-`maxLength` (mis. bio 500 karakter),
    di mana `teks` yang diketik bisa lebih panjang dari nilai yang akhirnya diterima.
    """
    target = teks if nilai_diharapkan is None else nilai_diharapkan
    terakhir = None

    for _ in range(percobaan):
        el = tunggu(driver, lokasi)
        _fokus_dan_pilih(driver, el)
        driver.execute_cdp_cmd("Input.insertText", {"text": teks})
        try:
            _tunggu_nilai(driver, lokasi, target)
            return el
        except TimeoutException:
            terakhir = driver.find_element(*lokasi).get_attribute("value")

    raise AssertionError(
        f"Field '{lokasi[1]}' gagal diisi dengan {teks[:40]!r} "
        f"(nilai terakhir: {terakhir!r}, diharapkan: {target[:40]!r})"
    )


def klik(driver, lokasi):
    """Scroll elemen ke tengah viewport lalu klik lewat JavaScript."""
    el = tunggu(driver, lokasi)
    driver.execute_script(
        "arguments[0].scrollIntoView({block: 'center', inline: 'nearest'});"
        "arguments[0].click();",
        el,
    )
    return el


def ada_toast(driver, teks, batas=2):
    try:
        WebDriverWait(driver, batas).until(EC.presence_of_element_located(toast(teks)))
        return True
    except TimeoutException:
        return False


def notifikasi(driver, batas=TIMEOUT):
    """
    Tunggu toast (judul 'Berhasil' atau 'Perhatian') lalu kembalikan
    pasangan (judul, isi pesan) agar kegagalan menyimpan terlihat jelas.
    """
    def tampil(d):
        for el in d.find_elements(By.XPATH, "//p[normalize-space()='Berhasil' or normalize-space()='Perhatian']"):
            if el.is_displayed():
                return el
        return False

    judul = WebDriverWait(driver, batas).until(tampil)
    isi = judul.find_element(By.XPATH, "following-sibling::p[1]").text.strip()
    return judul.text.strip(), isi


# ==========================================================================
# TC-01  Simpan profil dengan data valid           (EP: kelas valid)
# ==========================================================================
def test_TC01_simpan_profil_valid(profil):
    """
    Pre-condition : Mahasiswa sudah login dan berada di /profil.
    Data uji      : Nama "Nadia Putri Ramadhani", HP "081234567890",
                    Universitas "Universitas Brawijaya",
                    Bio "Mahasiswa Informatika yang tertarik pada pengembangan web."
    Expected      : Toast "Data profil dan berkas berhasil disimpan!" tampil,
                    dan data tetap ada setelah halaman dimuat ulang.
    """
    d = profil
    nama, hp, univ = "Nadia Putri Ramadhani", "081234567890", "Universitas Brawijaya"
    bio = "Mahasiswa Informatika yang tertarik pada pengembangan web."

    isi(d, input_by_label("Nama Lengkap"), nama)
    isi(d, input_by_label("Nomor WhatsApp / HP"), hp)
    isi(d, input_by_label("Universitas / Institut"), univ)
    if not nilai(d, input_by_label("Tahun Masuk")):
        isi(d, input_by_label("Tahun Masuk"), "2022")
    isi(d, BIO, bio)
    klik(d, SIMPAN_PROFIL)

    judul, pesan = notifikasi(d)
    assert judul == "Berhasil", f"Penyimpanan profil gagal: {pesan}"
    assert "berhasil disimpan" in pesan.lower(), f"Pesan tidak sesuai: {pesan}"

    # Bukti tersimpan di server: muat ulang lalu bandingkan isi field
    d.refresh()
    tunggu(d, input_by_label("Nama Lengkap"))
    tunggu_profil_siap(d)
    assert nilai(d, input_by_label("Nama Lengkap")) == nama
    assert nilai(d, input_by_label("Nomor WhatsApp / HP")) == hp
    assert nilai(d, input_by_label("Universitas / Institut")) == univ
    assert nilai(d, BIO) == bio


# ==========================================================================
# TC-02  Nama Lengkap kosong                       (EP: kelas tidak valid)
# ==========================================================================
def test_TC02_nama_kosong_ditolak(profil):
    """
    Pre-condition : Mahasiswa sudah login dan berada di /profil.
    Data uji      : Nama Lengkap (kosong), Nomor HP "081234567890"
    Expected      : Validasi 'required' browser menghalangi pengiriman:
                    form tidak terkirim dan toast sukses tidak muncul.
    """
    d = profil
    isi(d, input_by_label("Nama Lengkap"), "")
    isi(d, input_by_label("Nomor WhatsApp / HP"), "081234567890")
    nama = d.find_element(*input_by_label("Nama Lengkap"))
    klik(d, SIMPAN_PROFIL)

    assert d.execute_script("return arguments[0].validity.valueMissing;", nama) is True
    assert d.execute_script("return arguments[0].validationMessage;", nama) != ""
    assert not ada_toast(d, "berhasil disimpan", batas=1.5)
    assert d.current_url.endswith("/profil")


# ==========================================================================
# TC-03 dan TC-04  Batas panjang Bio 500 karakter  (BVA: batas atas dan +1)
# ==========================================================================
@pytest.mark.parametrize(
    "diketik, diterima",
    [
        (500, 500),   # TC-03: tepat di batas atas  -> semua diterima
        (501, 500),   # TC-04: batas atas + 1       -> karakter ke-501 ditolak
    ],
    ids=["TC-03", "TC-04"],
)
def test_bio_batas_500_karakter(profil, diketik, diterima):
    """
    Pre-condition : Mahasiswa sudah login dan berada di /profil.
    Data uji      : Bio berisi 500 karakter (TC-03) dan 501 karakter (TC-04)
    Expected      : Bio hanya menampung 500 karakter; penghitung menampilkan
                    "500/500 karakter"; karakter ke-501 tidak masuk.
    """
    d = profil
    teks = "A" * 500 + "B" * (diketik - 500)   # "B" menandai karakter yang melebihi batas
    diterima_teks = "A" * diterima
    isi(d, BIO, teks, nilai_diharapkan=diterima_teks)

    isi_bio = nilai(d, BIO)
    assert len(isi_bio) == diterima
    assert "B" not in isi_bio
    assert d.find_element(*BIO_COUNTER).text.strip() == f"{diterima}/500 karakter"


# ==========================================================================
# TC-05  Tambah pengalaman tanpa Posisi/Peran      (EP: kelas tidak valid)
# ==========================================================================
def test_TC05_pengalaman_tanpa_posisi_ditolak(profil):
    """
    Pre-condition : Mahasiswa sudah login dan berada di /profil.
    Data uji      : Posisi / Peran (kosong), Nama Tempat / Lembaga "BEM Fakultas Ilmu Komputer"
    Expected      : Toast error "Mohon isi minimal Posisi/Peran dan Nama
                    Tempat/Perusahaan." tampil; jumlah pengalaman tidak bertambah.
    """
    d = profil

    def jumlah():
        return int(re.search(r"(\d+)", d.find_element(*JUMLAH_PENGALAMAN).text).group(1))

    sebelum = jumlah()
    isi(d, input_by_label("Posisi / Peran"), "")
    isi(d, input_by_label("Nama Tempat / Lembaga"), "BEM Fakultas Ilmu Komputer")

    klik(d, TAMBAH_PENGALAMAN)
    if not ada_toast(d, "Mohon isi minimal"):
        # Fallback: klik langsung via JavaScript bila klik biasa tidak memicu handler React.
        d.execute_script("arguments[0].click();", d.find_element(*TAMBAH_PENGALAMAN))

    tunggu(d, toast("Mohon isi minimal Posisi/Peran dan Nama Tempat/Perusahaan."))
    assert jumlah() == sebelum


# ==========================================================================
# TC-06  Negatif BVA: IPK di atas batas 4.00 (4.01) ditolak
# ==========================================================================
def test_TC06_ipk_di_atas_batas_ditolak(profil):
    """Data uji: IPK 4.01 (> 4.00) -> ditolak validasi rangeOverflow."""
    d = profil
    el = isi(d, input_by_label("IPK Terakhir (Skala 4.00)"), "4.01")
    klik(d, SIMPAN_PROFIL)
    assert d.execute_script("return arguments[0].validity.rangeOverflow;", el) is True
    assert not ada_toast(d, "berhasil disimpan", batas=1.5)


# ==========================================================================
# TC-07  Negatif BVA: IPK negatif (-0.50) ditolak
# ==========================================================================
def test_TC07_ipk_negatif_ditolak(profil):
    """Data uji: IPK -0.50 (< 0.00) -> ditolak validasi rangeUnderflow."""
    d = profil
    el = isi(d, input_by_label("IPK Terakhir (Skala 4.00)"), "-0.50")
    klik(d, SIMPAN_PROFIL)
    assert d.execute_script("return arguments[0].validity.rangeUnderflow;", el) is True
    assert not ada_toast(d, "berhasil disimpan", batas=1.5)


# ==========================================================================
# TC-08  Negatif BVA: Tahun Masuk di bawah batas (1989 < 1990) ditolak
# ==========================================================================
def test_TC08_tahun_masuk_di_bawah_batas_ditolak(profil):
    """Data uji: Tahun Masuk 1989 (< 1990) -> ditolak validasi rangeUnderflow."""
    d = profil
    el = isi(d, input_by_label("Tahun Masuk"), "1989")
    klik(d, SIMPAN_PROFIL)
    assert d.execute_script("return arguments[0].validity.rangeUnderflow;", el) is True
    assert not ada_toast(d, "berhasil disimpan", batas=1.5)


# ==========================================================================
# TC-09  Negatif BVA: Tahun Masuk di atas batas (2100 > 2099) ditolak
# ==========================================================================
def test_TC09_tahun_masuk_di_atas_batas_ditolak(profil):
    """Data uji: Tahun Masuk 2100 (> 2099) -> ditolak validasi rangeOverflow."""
    d = profil
    el = isi(d, input_by_label("Tahun Masuk"), "2100")
    klik(d, SIMPAN_PROFIL)
    assert d.execute_script("return arguments[0].validity.rangeOverflow;", el) is True
    assert not ada_toast(d, "berhasil disimpan", batas=1.5)


# ==========================================================================
# TC-10  Negatif Format: LinkedIn URL tidak valid ditolak HTML5 type='url'
# ==========================================================================
def test_TC10_linkedin_url_tidak_valid_ditolak(profil):
    """Data uji: LinkedIn 'bukan-url-linkedin' -> typeMismatch True, tidak tersimpan."""
    d = profil
    el = isi(d, input_by_label("LinkedIn URL"), "bukan-url-linkedin")
    klik(d, SIMPAN_PROFIL)
    assert d.execute_script("return arguments[0].validity.typeMismatch;", el) is True
    assert not ada_toast(d, "berhasil disimpan", batas=1.5)


# ==========================================================================
# TC-11  Negatif Format: GitHub URL tidak valid ditolak HTML5 type='url'
# ==========================================================================
def test_TC11_github_url_tidak_valid_ditolak(profil):
    """Data uji: GitHub 'github-tanpa-http' -> typeMismatch True, tidak tersimpan."""
    d = profil
    el = isi(d, input_by_label("GitHub URL"), "github-tanpa-http")
    klik(d, SIMPAN_PROFIL)
    assert d.execute_script("return arguments[0].validity.typeMismatch;", el) is True
    assert not ada_toast(d, "berhasil disimpan", batas=1.5)


# ==========================================================================
# TC-12  Negatif Pengalaman: Tambah pengalaman tanpa Nama Tempat / Lembaga
# ==========================================================================
def test_TC12_pengalaman_tanpa_lembaga_ditolak(profil):
    """Data uji: Posisi 'Barista', Lembaga (kosong) -> toast error, jumlah tetap."""
    d = profil

    def jumlah():
        return int(re.search(r"(\d+)", d.find_element(*JUMLAH_PENGALAMAN).text).group(1))

    sebelum = jumlah()
    isi(d, input_by_label("Posisi / Peran"), "Barista Part-Time")
    isi(d, input_by_label("Nama Tempat / Lembaga"), "")
    klik(d, TAMBAH_PENGALAMAN)
    tunggu(d, toast("Mohon isi minimal Posisi/Peran dan Nama Tempat/Perusahaan."))
    assert jumlah() == sebelum


# ==========================================================================
# TC-13  Negatif Portofolio: Tambah karya tanpa Judul Karya ditolak
# ==========================================================================
def test_TC13_portofolio_tanpa_judul_ditolak(profil):
    """Data uji: Judul Karya (kosong), Kategori 'Web Dev' -> toast error, jumlah tetap."""
    d = profil

    def jumlah():
        return int(re.search(r"(\d+)", d.find_element(*JUMLAH_KARYA).text).group(1))

    sebelum = jumlah()
    isi(d, input_by_label("Judul Karya / Proyek"), "")
    isi(d, input_by_label("Kategori / Peran"), "Web Dev")
    klik(d, TAMBAH_KARYA)
    tunggu(d, toast("Mohon isi Judul Karya atau Nama Aktivitas."))
    assert jumlah() == sebelum


# ==========================================================================
# TC-14  Negatif Skill: Tambah skill kosong / spasi saja tidak ditambahkan
# ==========================================================================
def test_TC14_skill_kosong_spasi_ditolak(profil):
    """Data uji: Skill '     ' -> tidak memunculkan toast 'Keterampilan berhasil ditambahkan!'."""
    d = profil
    isi(d, INPUT_SKILL, "     ")
    klik(d, BTN_TAMBAH_SKILL)
    assert not ada_toast(d, "Keterampilan berhasil ditambahkan!", batas=1.5)


# ==========================================================================
# TC-15  Bio / Tentang Saya kosong tetap bisa disimpan & judul tetap tampil di CV
# ==========================================================================
def test_TC15_bio_kosong_judul_tentang_saya_tetap_tampil_di_cv(profil):
    """
    Verifikasi perbaikan bug: Bio (opsional) dikosongkan lalu disimpan ->
    simpan berhasil, dan di halaman /cv judul 'TENTANG SAYA' tetap tampil
    dengan teks placeholder bahwa ringkasan belum diisi.
    """
    d = profil
    if not nilai(d, input_by_label("Tahun Masuk")):
        isi(d, input_by_label("Tahun Masuk"), "2022")
    isi(d, BIO, "")
    klik(d, SIMPAN_PROFIL)
    judul, pesan = notifikasi(d)
    assert judul == "Berhasil", f"Gagal menyimpan profil saat bio kosong: {pesan}"

    d.get(f"{BASE_URL}/cv")
    WebDriverWait(d, TIMEOUT).until(
        lambda x: "Dokumen CV Mahasiswa" in x.find_element(By.TAG_NAME, "body").text
    )
    body = d.find_element(By.TAG_NAME, "body").text.lower()
    assert "tentang saya" in body, "Judul 'Tentang Saya' tidak tampil di CV saat bio kosong!"
    assert "belum ada ringkasan tentang saya yang diisi di profil." in body


# ==========================================================================
# TC-16 s.d. TC-20  Negatif Field Akademik Wajib Kosong
# ==========================================================================
@pytest.mark.parametrize(
    "label",
    [
        "Universitas / Institut",     # TC-16
        "Fakultas",                   # TC-17
        "Program Studi / Jurusan",    # TC-18
        "Tahun Masuk",                # TC-19
        "IPK Terakhir (Skala 4.00)",  # TC-20
    ],
    ids=["TC-16-univ", "TC-17-fakultas", "TC-18-prodi", "TC-19-tahun-masuk", "TC-20-ipk"],
)
def test_field_akademik_wajib_kosong_ditolak(profil, label):
    """Field akademik wajib dikosongkan -> ditolak validasi HTML5 valueMissing."""
    d = profil
    el = isi(d, input_by_label(label), "")
    klik(d, SIMPAN_PROFIL)
    assert d.execute_script("return arguments[0].validity.valueMissing;", el) is True
    assert not ada_toast(d, "berhasil disimpan", batas=1.5)


# ==========================================================================
# TC-21  Negatif: Sudah lulus (centang 'Belum lulus' OFF) & Tahun Lulus kosong
# ==========================================================================
def test_TC21_tahun_lulus_kosong_saat_sudah_lulus_ditolak(profil):
    """Jika checkbox 'Belum lulus' dimatikan dan Tahun Lulus kosong -> wajib ditolak."""
    d = profil
    cb = tunggu(d, (By.XPATH, "//label[contains(., 'Belum lulus')]//input[@type='checkbox']"))
    if cb.is_selected():
        d.execute_script("arguments[0].click();", cb)

    tahun_lulus_el = tunggu(d, (By.CSS_SELECTOR, "input[placeholder='Contoh: 2026']"))
    isi(d, (By.CSS_SELECTOR, "input[placeholder='Contoh: 2026']"), "")
    klik(d, SIMPAN_PROFIL)
    assert d.execute_script("return arguments[0].validity.valueMissing;", tahun_lulus_el) is True
    assert not ada_toast(d, "berhasil disimpan", batas=1.5)


# ==========================================================================
# TC-22  Negatif Format: Instagram URL tidak valid ditolak HTML5 type='url'
# ==========================================================================
def test_TC22_instagram_url_tidak_valid_ditolak(profil):
    """Data uji: Instagram 'bukan-url-instagram' -> typeMismatch True."""
    d = profil
    el = isi(d, input_by_label("Instagram URL"), "bukan-url-instagram")
    klik(d, SIMPAN_PROFIL)
    assert d.execute_script("return arguments[0].validity.typeMismatch;", el) is True
    assert not ada_toast(d, "berhasil disimpan", batas=1.5)


# ==========================================================================
# TC-23  Negatif Format: Tautan Karya Online tidak valid ditolak type='url'
# ==========================================================================
def test_TC23_tautan_karya_online_tidak_valid_ditolak(profil):
    """Data uji: Tautan karya 'link-karya-salah' -> typeMismatch True."""
    d = profil
    el = isi(d, input_by_label("Tautan / Link Karya Online (Opsional)"), "link-karya-salah")
    klik(d, SIMPAN_PROFIL)
    assert d.execute_script("return arguments[0].validity.typeMismatch;", el) is True
    assert not ada_toast(d, "berhasil disimpan", batas=1.5)


# ==========================================================================
# TC-24  Negatif Keamanan API: Endpoint profil tanpa token ditolak (401/403)
# ==========================================================================
def test_TC24_api_profil_tanpa_token_ditolak():
    """Request langsung ke /api/v1/profile tanpa Bearer token harus ditolak 401/403."""
    req = urllib.request.Request(
        f"{API_URL}/api/v1/profile",
        headers={"Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            status_code = resp.status
    except urllib.error.HTTPError as e:
        status_code = e.code
    assert status_code in (401, 403), f"Expected 401/403, got {status_code}"
