import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

BASE_URL = "http://localhost:5173"

@pytest.fixture
def driver():
    options = webdriver.EdgeOptions()
    d = webdriver.Edge(options=options)
    d.maximize_window()
    yield d
    d.quit()

def login_as(driver, email, password, expected_path):
    driver.get(f"{BASE_URL}/login")
    wait = WebDriverWait(driver, 15)
    wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "input[type='email']"))).send_keys(email)
    driver.find_element(By.CSS_SELECTOR, "input[type='password']").send_keys(password)
    driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
    wait.until(EC.url_contains(expected_path))

def test_tub182_validasi_input_faq_admin(driver):
    """TC-182-01 (Negatif): Validasi input pertanyaan FAQ < 5 karakter ditolak sistem."""
    wait = WebDriverWait(driver, 15)
    login_as(driver, "admin@paruhkita.test", "password123", "/admin/dashboard")
    driver.get(f"{BASE_URL}/admin/help-center")

    q_input = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "input[placeholder*='Bagaimana cara']")))
    a_input = driver.find_element(By.CSS_SELECTOR, "textarea[placeholder*='Tuliskan penjelasan']")
    submit_btn = driver.find_element(By.XPATH, "//button[contains(., 'Tambah FAQ')]")

    q_input.send_keys("Apa")
    a_input.send_keys("Jawaban lengkap minimal sepuluh karakter untuk pengujian validasi.")
    driver.execute_script("arguments[0].click();", submit_btn)

    alert_el = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "[role='alert']")))
    assert "minimal 5 karakter" in alert_el.text.lower()

def test_tub182_tambah_faq_dan_tampil_di_mahasiswa(driver):
    """TC-182-02 (Positif): Admin menambah FAQ baru dan Mahasiswa dapat mencarinya di Pusat Bantuan."""
    wait = WebDriverWait(driver, 15)
    login_as(driver, "admin@paruhkita.test", "password123", "/admin/dashboard")
    driver.get(f"{BASE_URL}/admin/help-center")

    q_input = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "input[placeholder*='Bagaimana cara']")))
    a_input = driver.find_element(By.CSS_SELECTOR, "textarea[placeholder*='Tuliskan penjelasan']")
    submit_btn = driver.find_element(By.XPATH, "//button[contains(., 'Tambah FAQ')]")

    q_input.send_keys("Bagaimana cara melamar kerja paruh waktu?")
    a_input.send_keys("Buka menu Cari lowongan, pilih posisi yang sesuai, lalu lengkapi berkas CV dan klik Kirim Lamaran.")
    driver.execute_script("arguments[0].click();", submit_btn)

    status_el = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "[role='status']")))
    assert "berhasil ditambahkan" in status_el.text.lower()

    # Cek di sisi Mahasiswa
    driver.delete_all_cookies()
    driver.execute_script("window.localStorage.clear(); window.sessionStorage.clear();")
    login_as(driver, "mahasiswa@paruhkita.test", "password123", "/dashboard")
    driver.get(f"{BASE_URL}/pusat-bantuan")

    search_box = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "input[placeholder*='Ketik kata kunci']")))
    search_box.send_keys("melamar kerja")
    faq_item = wait.until(EC.visibility_of_element_located((By.XPATH, "//p[contains(., 'Bagaimana cara melamar kerja paruh waktu?')]")))
    assert faq_item.is_displayed()

def test_tub183_admin_dokumentasi_penanganan_laporan(driver):
    """TC-183-01 (Positif): Admin mendokumentasikan hasil penanganan laporan pengaduan."""
    wait = WebDriverWait(driver, 15)
    login_as(driver, "admin@paruhkita.test", "password123", "/admin/dashboard")
    driver.get(f"{BASE_URL}/admin/reports")

    note_area = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "textarea[placeholder*='Catat hasil pemeriksaan']")))
    note_area.clear()
    note_area.send_keys("Bukti telah diperiksa dan peringatan resmi telah diteruskan kepada Merchant terkait.")

    save_btn = driver.find_element(By.XPATH, "//button[contains(., 'Simpan Dokumentasi Penanganan')]")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", save_btn)
    driver.execute_script("arguments[0].click();", save_btn)

    status_el = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "[role='status']")))
    assert "didokumentasikan" in status_el.text.lower()
