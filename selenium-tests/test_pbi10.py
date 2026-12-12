import os
import time

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

BASE_URL = os.environ.get("PARUHKITA_BASE_URL", "http://localhost:5173")
LOGIN_URL = f"{BASE_URL}/login"
# Akun mahasiswa seeder (DatabaseSeeder). Endpoint survei hanya mensyaratkan role mahasiswa
# dan dropdown perusahaan diisi dari merchant terverifikasi (is_verified=true), bukan riwayat lamaran.
STUDENT_EMAIL = os.environ.get("PARUHKITA_STUDENT_EMAIL", "mahasiswa@paruhkita.test")
STUDENT_PASSWORD = os.environ.get("PARUHKITA_STUDENT_PASSWORD", "password123")


def set_react_value(driver, element, value):
    """Mengisi input/textarea/select controlled React agar state langsung terbaca."""
    driver.execute_script(
        """
        const el = arguments[0];
        const val = arguments[1];
        const proto = el.tagName === 'TEXTAREA'
            ? window.HTMLTextAreaElement.prototype
            : (el.tagName === 'SELECT' ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype);
        const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
        setter.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        """,
        element,
        value,
    )


def ambil_opsi_skala(driver, nilai):
    """Mengambil 16 elemen opsi skala (radio, label, atau span/div) setelah judul kategori A. Upah."""
    n = str(nilai)
    radios = driver.find_elements(By.CSS_SELECTOR, f"input[type='radio'][value='{n}']")
    if len(radios) >= 16:
        return radios

    labels = driver.find_elements(
        By.XPATH, f"//*[contains(text(), 'A. Upah')]/following::label[normalize-space()='{n}']"
    )
    if len(labels) >= 16:
        return labels

    return driver.find_elements(
        By.XPATH, f"//*[contains(text(), 'A. Upah')]/following::*[not(*) and normalize-space()='{n}']"
    )


def klik_aman(driver, element):
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", element)
    driver.execute_script("arguments[0].click();", element)


def init_driver():
    chrome_options = Options()
    chrome_options.add_argument("--disable-dev-shm-usage")
    chrome_options.add_argument("--disable-extensions")
    chrome_options.add_argument("--disable-gpu")
    chrome_options.add_argument("--disable-software-rasterizer")
    chrome_options.add_argument("--no-sandbox")

    d = webdriver.Chrome(options=chrome_options)
    d.maximize_window()

    # 1. Login memakai akun testing mahasiswa
    d.get(LOGIN_URL)
    email_input = WebDriverWait(d, 15).until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "input[type='email']"))
    )

    quick_btns = d.find_elements(By.XPATH, f"//*[contains(text(), '{STUDENT_EMAIL}')]")
    if quick_btns:
        klik_aman(d, quick_btns[0])
        time.sleep(0.3)

    email_input = d.find_element(By.CSS_SELECTOR, "input[type='email']")
    if (email_input.get_attribute("value") or "").strip().lower() != STUDENT_EMAIL.lower():
        set_react_value(d, email_input, STUDENT_EMAIL)
        password_input = d.find_element(By.CSS_SELECTOR, "input[type='password']")
        set_react_value(d, password_input, STUDENT_PASSWORD)

    btn_masuk = WebDriverWait(d, 10).until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Masuk')]"))
    )
    klik_aman(d, btn_masuk)

    # 2. Masuk Kesiapan Karir -> klik Komunitas -> scroll & klik Isi Survei
    WebDriverWait(d, 20).until(EC.url_contains("/kesiapan-karier"))

    nav_komunitas = WebDriverWait(d, 15).until(
        EC.presence_of_element_located((By.XPATH, "//nav//*[normalize-space()='Komunitas']"))
    )
    klik_aman(d, nav_komunitas)
    WebDriverWait(d, 15).until(EC.url_contains("/komunitas"))

    # Tautan "Isi Survei Kelayakan" pada panel kanan halaman Komunitas (Komunitas.jsx).
    xpath_tombol_survei = (
        "//a[@href='/komunitas/survei'] | "
        "//a[contains(@href, '/komunitas/survei')] | "
        "//a[contains(normalize-space(), 'Isi Survei Kelayakan')]"
    )
    btn_survei = WebDriverWait(d, 15).until(
        EC.presence_of_element_located((By.XPATH, xpath_tombol_survei))
    )
    klik_aman(d, btn_survei)

    WebDriverWait(d, 15).until(EC.url_contains("/komunitas/survei"))
    WebDriverWait(d, 15).until(
        EC.visibility_of_element_located(
            (By.XPATH, "//*[contains(text(), 'Informasi Perusahaan dan Pengalaman Kerja')]")
        )
    )
    return d


def isi_langkah_1(driver, posisi, departemen, centang_konfirmasi):
    WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located(
            (By.XPATH, "//*[contains(text(), 'Informasi Perusahaan dan Pengalaman Kerja')]")
        )
    )

    # 1) Pilih perusahaan pertama dari dropdown (opsi diisi oleh GET /v1/student/workplace-surveys/companies;
    #    hanya merchant terverifikasi. Seed default `php artisan db:seed` membuat merchant@paruhkita.test approved.)
    select_perusahaan = WebDriverWait(driver, 10).until(
        EC.presence_of_element_located((By.XPATH, "//label[contains(., 'Pilih perusahaan')]//select"))
    )
    try:
        WebDriverWait(driver, 20).until(lambda d: len(Select(select_perusahaan).options) > 1)
    except Exception:
        opsi = [o.text.strip() for o in Select(select_perusahaan).options]
        raise AssertionError(
            "Dropdown perusahaan tidak terisi opsi merchant. Pastikan backend+seeder jalan "
            f"(akun {STUDENT_EMAIL}, merchant terverifikasi ada). "
            f"Opsi saat ini: {opsi}"
        )
    select_perusahaan = driver.find_element(By.XPATH, "//label[contains(., 'Pilih perusahaan')]//select")
    opsi_valid = [o for o in Select(select_perusahaan).options if (o.get_attribute("value") or "").strip()]
    if not opsi_valid:
        raise AssertionError("Tidak ada opsi perusahaan valid pada dropdown survei.")
    set_react_value(driver, select_perusahaan, opsi_valid[0].get_attribute("value"))

    # 2) Isi Posisi & Departemen
    input_posisi = driver.find_element(By.XPATH, "//label[contains(., 'Posisi yang pernah ditempati')]//input")
    set_react_value(driver, input_posisi, posisi or "")

    input_departemen = driver.find_element(By.XPATH, "//label[contains(., 'Departemen / bidang')]//input")
    set_react_value(driver, input_departemen, departemen or "")

    # 3) Isi Tanggal mulai & Tanggal selesai
    input_mulai = driver.find_element(By.XPATH, "//label[contains(., 'Tanggal mulai')]//input")
    input_selesai = driver.find_element(By.XPATH, "//label[contains(., 'Tanggal selesai')]//input")
    set_react_value(driver, input_mulai, "2026-06-01")
    set_react_value(driver, input_selesai, "2026-08-31")

    # 4) Centang checkbox konfirmasi pengalaman kerja
    checkbox = driver.find_element(By.XPATH, "//label[contains(., 'Saya pernah bekerja')]//input[@type='checkbox']")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", checkbox)
    if centang_konfirmasi != checkbox.is_selected():
        klik_aman(driver, checkbox)
    time.sleep(0.2)

    # 5) Klik Lanjutkan hanya jika seluruh data wajib sudah valid (button enabled)
    btn_lanjut = driver.find_element(By.XPATH, "//button[contains(., 'Lanjutkan')]")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", btn_lanjut)
    data_lengkap = bool(posisi and departemen and centang_konfirmasi)
    if data_lengkap:
        btn_lanjut = WebDriverWait(driver, 10).until(
            EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Lanjutkan')]"))
        )
        klik_aman(driver, btn_lanjut)
    return btn_lanjut


def jalankan_skenario_pbi10(driver, tc_id, posisi, departemen, centang, expected, is_first=False):
    print(f"\n=== Menjalankan {tc_id} ({expected}) ===")
    if not is_first:
        driver.get(f"{BASE_URL}/komunitas/survei")
        WebDriverWait(driver, 15).until(EC.url_contains("/komunitas/survei"))

    btn_lanjut = isi_langkah_1(driver, posisi, departemen, centang)

    if expected == "sukses":
        # Langkah 2: Formulir Survei Kelayakan Tempat Kerja (16 pernyataan)
        WebDriverWait(driver, 15).until(
            EC.visibility_of_element_located(
                (By.XPATH, "//*[contains(text(), 'Formulir Survei Kelayakan Tempat Kerja')]")
            )
        )

        opsi_3 = ambil_opsi_skala(driver, 3)
        opsi_4 = ambil_opsi_skala(driver, 4)
        opsi_5 = ambil_opsi_skala(driver, 5)

        skor_figma = [
            4, 4, 5, 4,  # A. Upah (rata-rata 4,25/5)
            4, 4, 3, 4,  # B. Jam Kerja (rata-rata 3,75/5)
            5, 4, 4, 5,  # C. Keamanan (rata-rata 4,50/5)
            5, 4, 5, 4,  # D. Kejelasan Tugas (rata-rata 4,50/5)
        ]

        assert len(opsi_4) >= 16, f"Ditemukan {len(opsi_4)} opsi skala, seharusnya 16 pernyataan."

        for idx, nilai in enumerate(skor_figma):
            target = opsi_3[idx] if nilai == 3 else (opsi_5[idx] if nilai == 5 else opsi_4[idx])
            klik_aman(driver, target)

        # Isi Komentar tambahan (opsional) sesuai teks Figma
        textareas = driver.find_elements(By.TAG_NAME, "textarea")
        if textareas:
            set_react_value(
                driver,
                textareas[0],
                "Pembayaran upah tepat waktu dan tugas sehari-hari cukup jelas. "
                "Jadwal istirahat saat kedai ramai sebaiknya dibuat lebih teratur.",
            )

        # Langkah 3: Klik Review Jawaban -> masuk Review Jawaban Survei
        btn_review = WebDriverWait(driver, 10).until(
            EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Review Jawaban')]"))
        )
        klik_aman(driver, btn_review)

        WebDriverWait(driver, 15).until(
            EC.visibility_of_element_located((By.XPATH, "//*[contains(text(), 'Review Jawaban Survei')]"))
        )

        # Langkah 4: Klik Kirim Survei -> masuk Survei Berhasil Dikirim
        btn_kirim = WebDriverWait(driver, 10).until(
            EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Kirim Survei')]"))
        )
        klik_aman(driver, btn_kirim)

        sukses_heading = WebDriverWait(driver, 20).until(
            EC.visibility_of_element_located((By.XPATH, "//*[contains(text(), 'Survei Berhasil Dikirim')]"))
        )
        assert "Survei Berhasil Dikirim" in sukses_heading.text
        print(f"[PASS] {tc_id}: Survei kelayakan lengkap Langkah 1 s.d. 4 berhasil dikirim.")
    else:
        # Untuk TC-02 & TC-03: tombol Lanjutkan tetap disabled dan halaman bertahan di Langkah 1
        assert not btn_lanjut.is_enabled()
        step1_title = driver.find_element(
            By.XPATH, "//*[contains(text(), 'Informasi Perusahaan dan Pengalaman Kerja')]"
        )
        assert step1_title.is_displayed()
        print(f"[PASS] {tc_id}: Tombol Lanjutkan tetap nonaktif dan form bertahan di Langkah 1.")


if __name__ == "__main__":
    skenario = [
        ("TC-01", "Barista", "Operasional Kedai", True, "sukses"),
        ("TC-02", "Barista", "Operasional Kedai", False, "tetap_step1"),
        ("TC-03", "", "", True, "tetap_step1"),
    ]

    driver = init_driver()
    try:
        for i, (tc_id, posisi, departemen, centang, expected) in enumerate(skenario):
            jalankan_skenario_pbi10(
                driver, tc_id, posisi, departemen, centang, expected, is_first=(i == 0)
            )
            time.sleep(1)
        print("\nSemua skenario PBI 10 (TC-01 s.d. TC-03) PASSED!")
    finally:
        driver.quit()