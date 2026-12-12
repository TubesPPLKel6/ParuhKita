import os
import re
import tempfile
import time
from selenium import webdriver
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

BASE_URL = os.environ.get("PARUHKITA_BASE_URL", "http://localhost:5173")
API_BASE_URL = os.environ.get("PARUHKITA_API_URL", "http://127.0.0.1:8000/api")
LOGIN_URL = f"{BASE_URL}/login"

# Akun mahasiswa yang sudah "approved" (dibuat oleh VerificationDemoSeeder pada APP_ENV=local).
# LamarLowongan.jsx menolak menampilkan formulir bila KTM belum terverifikasi.
STUDENT_EMAIL = os.environ.get("PARUHKITA_STUDENT_EMAIL", "audit.student.approved@paruhkita.test")
STUDENT_PASSWORD = os.environ.get("PARUHKITA_STUDENT_PASSWORD", "password123")

MOTIVASI_VALID = (
    "Saya mahasiswa aktif yang ingin menambah pengalaman kerja paruh waktu. "
    "Saya terbiasa melayani pelanggan, bekerja dalam tim, dan menjaga kerapian "
    "area kerja. Saya bersedia bekerja sesuai jadwal shift yang tersedia dan "
    "berkomitmen menyelesaikan setiap tanggung jawab dengan baik."
)


def set_react_value(driver, element, value):
    """Mengisi input/textarea controlled React agar state langsung ter-update."""
    driver.execute_script(
        """
        const el = arguments[0];
        const val = arguments[1];
        const proto = el.tagName === 'TEXTAREA'
            ? window.HTMLTextAreaElement.prototype
            : window.HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
        setter.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        """,
        element,
        value,
    )


def klik_aman(driver, element):
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", element)
    driver.execute_script("arguments[0].click();", element)


def buat_dummy_pdfs(tmp_dir):
    """Membuat berkas PDF valid untuk simulasi unggah CV dan KTM."""
    pdf_bytes = (
        b"%PDF-1.4\n"
        b"1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n"
        b"2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n"
        b"3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R>>endobj\n"
        b"xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n"
        b"0000000058 00000 n \n0000000115 00000 n \n"
        b"trailer<</Size 4/Root 1 0 R>>\nstartxref\n182\n%%EOF\n"
    )
    cv_path = os.path.join(tmp_dir, "CV_Budi_Santoso.pdf")
    ktm_path = os.path.join(tmp_dir, "KTM_Budi_Santoso.pdf")
    with open(cv_path, "wb") as f:
        f.write(pdf_bytes)
    with open(ktm_path, "wb") as f:
        f.write(pdf_bytes)
    return {"cv": cv_path, "ktm": ktm_path}


def ambil_lowongan_lewat_api(driver):
    """Mengambil daftar lowongan langsung dari API memakai token sesi login."""
    script = """
        const url = arguments[0];
        const done = arguments[arguments.length - 1];
        try {
          const token = sessionStorage.getItem('pk_token');
          const headers = { 'Accept': 'application/json' };
          if (token) headers.Authorization = 'Bearer ' + token;
          fetch(url, { headers })
            .then((response) => response.json())
            .then((body) => done({ ok: true, jobs: body.data || [] }))
            .catch((error) => done({ ok: false, error: String(error) }));
        } catch (error) {
          done({ ok: false, error: String(error) });
        }
    """
    try:
        driver.set_script_timeout(15)
        return driver.execute_async_script(script, f"{API_BASE_URL}/v1/jobs")
    except Exception as error:
        return {"ok": False, "error": str(error)}


def cari_lowongan_belum_dilamar(d):
    """Menentukan URL lamaran untuk lowongan yang belum dilamar dan kuotanya tersedia."""
    d.get(f"{BASE_URL}/lowongan")
    WebDriverWait(d, 15).until(
        lambda x: x.find_elements(By.XPATH, "//main//h3")
        or x.find_elements(By.XPATH, "//main//button[normalize-space()='Lamar Sekarang']")
    )

    hasil_api = ambil_lowongan_lewat_api(d)
    if hasil_api.get("ok"):
        kandidat = []
        for job in hasil_api.get("jobs", []):
            sisa = job.get("remaining_quota")
            if sisa is None:
                sisa = job.get("quota", 0)
            try:
                sisa = int(sisa)
            except (TypeError, ValueError):
                sisa = 0
            if not job.get("is_applied") and sisa > 0 and job.get("id") is not None:
                kandidat.append((sisa, job["id"]))

        if kandidat:
            kandidat.sort(reverse=True)
            return f"{BASE_URL}/lowongan/{kandidat[0][1]}/lamar"

    tombol_lamar = d.find_elements(
        By.XPATH, "//main//button[normalize-space()='Lamar Sekarang']"
    )
    if tombol_lamar:
        klik_aman(d, tombol_lamar[0])
        try:
            WebDriverWait(d, 10).until(lambda x: re.search(r"/lowongan/\d+$", x.current_url))
            match = re.search(r"/lowongan/(\d+)", d.current_url)
            if match:
                return f"{BASE_URL}/lowongan/{match.group(1)}/lamar"
        except Exception:
            pass

    raise RuntimeError(
        f"Tidak ada lowongan yang dapat dilamar oleh {STUDENT_EMAIL}. "
        "Semua lowongan aktif kemungkinan sudah dilamar atau kuotanya penuh. "
        "Reset data dengan `php artisan migrate:fresh --seed` lalu ulangi tes."
    )


def init_driver():
    chrome_options = Options()
    chrome_options.add_argument("--disable-dev-shm-usage")
    chrome_options.add_argument("--disable-extensions")
    chrome_options.add_argument("--disable-gpu")
    chrome_options.add_argument("--disable-software-rasterizer")
    chrome_options.add_argument("--no-sandbox")

    d = webdriver.Chrome(options=chrome_options)
    d.maximize_window()

    # 1. Login 1x dengan akun mahasiswa terverifikasi (mencegah rate limit login)
    d.get(LOGIN_URL)
    email_input = WebDriverWait(d, 10).until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "input[type='email']"))
    )
    password_input = d.find_element(By.CSS_SELECTOR, "input[type='password']")
    set_react_value(d, email_input, STUDENT_EMAIL)
    set_react_value(d, password_input, STUDENT_PASSWORD)

    btn_masuk = d.find_element(By.XPATH, "//button[contains(., 'Masuk')]")
    klik_aman(d, btn_masuk)

    try:
        WebDriverWait(d, 15).until(EC.url_contains("/kesiapan-karier"))
    except TimeoutException:
        raise RuntimeError(
            f"Login sebagai {STUDENT_EMAIL} gagal. Pastikan akun tersebut ada dan berstatus "
            "terverifikasi; jalankan `php artisan migrate:fresh --seed` pada APP_ENV=local agar "
            "VerificationDemoSeeder membuat akun audit.student.approved@paruhkita.test."
        )
    nav_lowongan = WebDriverWait(d, 15).until(
        EC.presence_of_element_located((By.XPATH, "//nav//*[contains(text(), 'Cari lowongan')]"))
    )
    klik_aman(d, nav_lowongan)
    WebDriverWait(d, 15).until(EC.url_contains("/lowongan"))

    # 3. Tentukan lowongan yang belum pernah dilamar untuk pengujian
    d.target_lamar_url = cari_lowongan_belum_dilamar(d)
    return d


def tunggu_form_lamaran(driver, timeout=15):
    """Menunggu heading tahap 1; memberi pesan jelas bila form tidak tampil."""
    try:
        WebDriverWait(driver, timeout).until(
            EC.visibility_of_element_located(
                (By.XPATH, "//main//h1[normalize-space()='Formulir Pengajuan Lamaran']")
            )
        )
        return
    except TimeoutException:
        if driver.find_elements(By.XPATH, "//*[contains(text(), 'Verifikasi KTM diperlukan')]"):
            raise RuntimeError(
                f"Akun {STUDENT_EMAIL} belum terverifikasi KTM sehingga formulir lamaran tidak "
                "tampil. Gunakan akun mahasiswa dengan status verifikasi 'approved'."
            )
        alert = driver.find_elements(By.XPATH, "//main//*[@role='alert']")
        detail = alert[0].text if alert else "(tidak ada pesan)"
        raise RuntimeError(
            f"Formulir lamaran tidak muncul pada {driver.current_url}. Detail: {detail}"
        )


def isi_formulir_pengajuan(driver, motivasi, setuju_jadwal):
    tunggu_form_lamaran(driver)

    textareas = driver.find_elements(By.XPATH, "//main//textarea")
    if textareas:
        set_react_value(driver, textareas[0], motivasi)

    checkbox = driver.find_element(
        By.XPATH,
        "//main//label[contains(., 'Saya bersedia bekerja')]//input[@type='checkbox']",
    )
    if setuju_jadwal != checkbox.is_selected():
        klik_aman(driver, checkbox)

    btn_lanjut_syarat = driver.find_element(
        By.XPATH, "//button[contains(., 'Lanjutkan ke Persyaratan')]"
    )
    if btn_lanjut_syarat.is_enabled():
        klik_aman(driver, btn_lanjut_syarat)
    return btn_lanjut_syarat


def unggah_dokumen_wajib(driver, dummy_pdfs):
    """Mengunggah CV / Resume dan KTM / Bukti Mahasiswa Aktif tepat ke input masing-masing kartu."""
    cv_input = WebDriverWait(driver, 10).until(
        EC.presence_of_element_located(
            (By.XPATH, "//*[contains(text(), 'CV / Resume')]/following::input[@type='file'][1]")
        )
    )
    cv_input.send_keys(dummy_pdfs["cv"])
    WebDriverWait(driver, 10).until(
        EC.presence_of_element_located((By.XPATH, "//*[contains(text(), 'CV_Budi_Santoso.pdf')]"))
    )

    ktm_input = WebDriverWait(driver, 10).until(
        EC.presence_of_element_located(
            (By.XPATH, "//*[contains(text(), 'KTM / Bukti Mahasiswa Aktif')]/following::input[@type='file'][1]")
        )
    )
    ktm_input.send_keys(dummy_pdfs["ktm"])
    WebDriverWait(driver, 10).until(
        EC.presence_of_element_located((By.XPATH, "//*[contains(text(), 'KTM_Budi_Santoso.pdf')]"))
    )


def jalankan_skenario_pbi5(driver, dummy_pdfs, tc_id, motivasi, setuju_jadwal, unggah_dokumen, expected):
    print(f"\n=== Menjalankan {tc_id} ({expected}) ===")
    driver.get(driver.target_lamar_url)
    isi_formulir_pengajuan(driver, motivasi, setuju_jadwal)

    if expected == "tetap_formulir":
        tunggu_form_lamaran(driver, 5)
        print(f"[PASS] {tc_id}: Form tertahan saat motivasi kosong & jadwal tidak dicentang.")
        return

    WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located((By.XPATH, "//*[contains(text(), 'Melengkapi Persyaratan Lamaran')]"))
    )

    if not unggah_dokumen:
        btn_lanjut = driver.find_element(
            By.XPATH, "//button[contains(., 'Lanjutkan') and not(contains(., 'Persyaratan'))]"
        )
        assert not btn_lanjut.is_enabled()
        print(f"[PASS] {tc_id}: Tombol Lanjutkan nonaktif karena dokumen wajib belum lengkap.")
        return

    unggah_dokumen_wajib(driver, dummy_pdfs)

    btn_lanjut = WebDriverWait(driver, 10).until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(., 'Lanjutkan') and not(contains(., 'Persyaratan'))]")
        )
    )
    klik_aman(driver, btn_lanjut)

    WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located((By.XPATH, "//*[contains(text(), 'Konfirmasi dan Pengiriman Lamaran')]"))
    )
    btn_kirim = WebDriverWait(driver, 10).until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Kirim Lamaran')]"))
    )
    klik_aman(driver, btn_kirim)

    sukses_heading = WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located((By.XPATH, "//*[contains(text(), 'Lamaran Berhasil Dikirim')]"))
    )
    assert "Lamaran Berhasil Dikirim" in sukses_heading.text

    link_lamaran_saya = driver.find_elements(
        By.XPATH, "//a[contains(@href, '/lamaran') and contains(., 'Lamaran Saya')]"
    )
    if link_lamaran_saya:
        klik_aman(driver, link_lamaran_saya[0])
    else:
        nav_lamaran = driver.find_element(By.XPATH, "//nav//*[contains(text(), 'Lamaran saya')]")
        klik_aman(driver, nav_lamaran)

    WebDriverWait(driver, 15).until(EC.url_contains("/lamaran"))
    WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located((By.XPATH, "//*[contains(text(), 'Lamaran Saya')]"))
    )

    btn_lihat_detail = WebDriverWait(driver, 10).until(
        EC.element_to_be_clickable(
            (By.XPATH, "//main//a[contains(., 'Lihat Detail')] | //main//button[contains(., 'Lihat Detail')]")
        )
    )
    klik_aman(driver, btn_lihat_detail)

    detail_status_heading = WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located(
            (By.XPATH, "//*[contains(text(), 'Detail Status dan Perkembangan Seleksi')]")
        )
    )
    assert detail_status_heading.is_displayed()
    print(f"[PASS] {tc_id}: Alur lamaran lengkap sampai Detail Status Seleksi berhasil.")


if __name__ == "__main__":
    skenario = [
        ("TC-01", MOTIVASI_VALID, True, True, "sukses"),
        ("TC-02", "", False, True, "tetap_formulir"),
        ("TC-03", MOTIVASI_VALID, True, False, "tertahan_syarat"),
    ]

    with tempfile.TemporaryDirectory(prefix="dokumen_lamaran_") as tmp_dir:
        dummy_pdfs = buat_dummy_pdfs(tmp_dir)
        driver = init_driver()
        try:
            for tc_id, motivasi, setuju_jadwal, unggah_dokumen, expected in skenario:
                jalankan_skenario_pbi5(
                    driver, dummy_pdfs, tc_id, motivasi, setuju_jadwal, unggah_dokumen, expected
                )
                time.sleep(1)
            print("\nSemua skenario PBI 5 (TC-01 s.d. TC-03) PASSED!")
        finally:
            driver.quit()