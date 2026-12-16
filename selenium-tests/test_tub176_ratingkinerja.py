"""
Selenium E2E Test Suite - TUB-176 / PBI-17 Manajemen Rating & Catatan Kinerja
============================================================================

Mencakup 10 test case (8 Positive, 2 Negative) berdasarkan dokumen
"TUB-176 Manajemen Rating dan Catatan Kinerja.xlsx":

  TC.WEV.001.001  Positive / Membuat & mempublikasikan rating kinerja valid
  TC.WEV.001.002  Negative / Validasi form penilaian kosong (rating + catatan)
  TC.WEV.001.003  Negative / Validasi catatan kinerja kosong
  TC.WEV.001.004  Positive / Menyimpan penilaian sebagai Draft
  TC.WEV.001.005  Positive / BVA batas bawah rating (Skor 1)
  TC.WEV.001.006  Positive / BVA batas atas rating (Skor 5)
  TC.WEV.001.007  Positive / Rentang opsi rating hanya 1–5
  TC.WEV.001.008  Positive / Mengubah draft lalu mempublikasikannya
  TC.WEV.002.001  Positive / Menghapus penilaian berstatus Draft
  TC.WEV.003.001  Positive / Mahasiswa melihat riwayat kinerja (read-only)

Prasyarat:
  - Frontend berjalan di http://localhost:5173
  - Backend berjalan di http://127.0.0.1:8000
  - Database sudah di-seed (minimal DatabaseSeeder)
  - Akun merchant: merchant@paruhkita.test / password123
  - Data uji TUB-176 disiapkan oleh PerformanceSeleniumSeeder. Suite ini
    menjalankan seeder tersebut otomatis saat sesi pytest dimulai (bisa
    dilewati dengan PARUHKITA_SKIP_SEED=1 bila data sudah disiapkan manual).

Cara menjalankan semua test case (satu browser baru per test case):
    paruhkita-fe\\.venv\\Scripts\\python.exe -m pytest selenium-tests\\test_tub176_ratingkinerja.py -v

Menjalankan SATU test case saja (pilih salah satu):
    paruhkita-fe\\.venv\\Scripts\\python.exe -m pytest selenium-tests\\test_tub176_ratingkinerja.py -v -k "TC.WEV.001.001"
    paruhkita-fe\\.venv\\Scripts\\python.exe -m pytest "selenium-tests\\test_tub176_ratingkinerja.py::test_tub176_ratingkinerja[TC.WEV.001.001]" -v

Setiap test case membuka browser dan login sendiri. Seeder data uji dijalankan
sekali per sesi pytest; tiap test case memakai mahasiswa uji yang berbeda
sehingga bisa dijalankan satu per satu tanpa urutan tertentu.

Environment opsional:
    PARUHKITA_BASE_URL    (default: http://localhost:5173)
    PARUHKITA_BROWSER     (edge|chrome, default: edge)
    PARUHKITA_HEADLESS    (1 untuk headless, default: headed)
    PARUHKITA_BACKEND_DIR (default: ../paruhkita-api relatif terhadap file ini)
    PARUHKITA_PHP         (default: php)
    PARUHKITA_SKIP_SEED   (1 untuk tidak menjalankan seeder otomatis)
"""

import os
import subprocess
import time
from pathlib import Path

import pytest
from selenium import webdriver
from selenium.common.exceptions import TimeoutException, WebDriverException
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

BASE_URL = os.getenv("PARUHKITA_BASE_URL", "http://localhost:5173").rstrip("/")

MERCHANT_ACCOUNT = {"email": "merchant@paruhkita.test", "password": "password123"}
STUDENT_READONLY_ACCOUNT = {
    "email": "selenium.perf.09@paruhkita.test",
    "password": "password123",
}

WORK_HISTORY_PATH = "/merchant/work-history"
STUDENT_HISTORY_PATH = "/riwayat-kinerja"

DEFAULT_TIMEOUT = 45
SHORT_WAIT = 10

# Nama mahasiswa disiapkan oleh PerformanceSeleniumSeeder.
STUDENT_01 = "Selenium Perf 01"
STUDENT_02 = "Selenium Perf 02"
STUDENT_03 = "Selenium Perf 03"
STUDENT_04 = "Selenium Perf 04"
STUDENT_05 = "Selenium Perf 05"
STUDENT_06 = "Selenium Perf 06"
STUDENT_07 = "Selenium Perf 07"
STUDENT_08 = "Selenium Perf 08"

READ_ONLY_NOTE = "SELENIUM READ ONLY: Disiplin, tepat waktu, dan komunikatif selama masa kerja."

BACKEND_DIR = Path(
    os.getenv("PARUHKITA_BACKEND_DIR", Path(__file__).resolve().parents[1] / "paruhkita-api")
)

CURRENT_ROLE = None


# ---------------------------------------------------------------------------
# Persiapan data uji
# ---------------------------------------------------------------------------
def seed_performance_data():
    """Jalankan PerformanceSeleniumSeeder agar suite repeatable."""
    if os.getenv("PARUHKITA_SKIP_SEED", "0") == "1":
        print("PARUHKITA_SKIP_SEED=1 -> seeder data uji dilewati.")
        return

    seeder = BACKEND_DIR / "database" / "seeders" / "PerformanceSeleniumSeeder.php"
    if not seeder.exists():
        print(
            f"WARNING: Seeder tidak ditemukan di {seeder}. "
            "Pastikan data uji TUB-176 sudah disiapkan manual."
        )
        return

    php = os.getenv("PARUHKITA_PHP", "php")
    try:
        result = subprocess.run(
            [php, "artisan", "db:seed", "--class=PerformanceSeleniumSeeder", "--force", "--no-interaction"],
            cwd=str(BACKEND_DIR),
            capture_output=True,
            text=True,
            timeout=180,
        )
    except FileNotFoundError:
        print(f"WARNING: '{php}' tidak ditemukan. Seeder data uji TUB-176 dilewati.")
        return

    if result.stdout.strip():
        print(result.stdout.strip())
    if result.returncode != 0:
        raise RuntimeError(
            "Gagal menjalankan PerformanceSeleniumSeeder.\n"
            f"STDOUT:\n{result.stdout}\nSTDERR:\n{result.stderr}"
        )


# ---------------------------------------------------------------------------
# Driver & utilitas umum
# ---------------------------------------------------------------------------
def create_driver():
    browser = os.getenv("PARUHKITA_BROWSER", "edge").strip().lower()
    headless = os.getenv("PARUHKITA_HEADLESS", "0") == "1"

    if browser == "chrome":
        options = webdriver.ChromeOptions()
        if headless:
            options.add_argument("--headless=new")
        options.add_argument("--window-size=1600,1000")
        driver = webdriver.Chrome(options=options)
    else:
        options = webdriver.EdgeOptions()
        if headless:
            options.add_argument("--headless=new")
        options.add_argument("--window-size=1600,1000")
        try:
            driver = webdriver.Edge(options=options)
        except WebDriverException:
            chrome_options = webdriver.ChromeOptions()
            if headless:
                chrome_options.add_argument("--headless=new")
            chrome_options.add_argument("--window-size=1600,1000")
            driver = webdriver.Chrome(options=chrome_options)

    driver.maximize_window()
    driver.set_page_load_timeout(90)
    driver.set_script_timeout(60)
    return driver


def body_text(driver):
    try:
        return driver.execute_script("return document.body ? document.body.innerText : ''") or ""
    except WebDriverException:
        return ""


def current_path(driver):
    try:
        return driver.execute_script("return window.location.pathname") or ""
    except WebDriverException:
        return ""


def wait_body_contains(driver, needle, timeout=DEFAULT_TIMEOUT):
    needle = needle.lower()
    return WebDriverWait(driver, timeout).until(lambda d: needle in body_text(d).lower())


def wait_body_not_contains(driver, needle, timeout=DEFAULT_TIMEOUT):
    needle = needle.lower()
    return WebDriverWait(driver, timeout).until(lambda d: needle not in body_text(d).lower())


def wait_app_ready(driver, timeout=45):
    try:
        return wait_body_not_contains(driver, "memuat data...", timeout)
    except TimeoutException:
        return False


def spa_go(driver, path):
    driver.execute_script(
        "window.history.pushState({}, '', arguments[0]);"
        "window.dispatchEvent(new PopStateEvent('popstate'));",
        path,
    )


def open_path(driver, path, expected_text=None, timeout=DEFAULT_TIMEOUT):
    """Buka halaman dengan navigasi penuh agar state React selalu segar."""
    driver.get(f"{BASE_URL}{path}")
    WebDriverWait(driver, timeout).until(lambda d: current_path(d) == path)
    if expected_text:
        wait_body_contains(driver, expected_text, timeout)


def xpath_literal(value):
    if '"' not in value:
        return f'"{value}"'
    if "'" not in value:
        return f"'{value}'"
    parts = value.split('"')
    return "concat(" + ', \'"\', '.join(f'"{part}"' for part in parts) + ")"


# ---------------------------------------------------------------------------
# Login
# ---------------------------------------------------------------------------
def wait_for_login_form(driver, timeout=DEFAULT_TIMEOUT):
    return WebDriverWait(driver, timeout).until(
        EC.element_to_be_clickable((By.CSS_SELECTOR, "input[type='email'], input[name='email']"))
    )


def clear_session(driver):
    global CURRENT_ROLE
    CURRENT_ROLE = None
    driver.delete_all_cookies()
    driver.get(f"{BASE_URL}/login")
    try:
        driver.execute_script("window.localStorage.clear(); window.sessionStorage.clear();")
    except WebDriverException:
        pass
    driver.get(f"{BASE_URL}/login")
    wait_for_login_form(driver)


def login(driver, email, password, role_key=None):
    global CURRENT_ROLE
    if role_key and CURRENT_ROLE == role_key and "/login" not in driver.current_url:
        return

    clear_session(driver)

    email_input = wait_for_login_form(driver)
    password_input = driver.find_element(By.CSS_SELECTOR, "input[type='password']")

    email_input.clear()
    email_input.send_keys(email)
    password_input.clear()
    password_input.send_keys(password)

    WebDriverWait(driver, SHORT_WAIT).until(
        EC.element_to_be_clickable((By.CSS_SELECTOR, "button[type='submit']"))
    ).click()

    try:
        WebDriverWait(driver, 30).until(lambda d: "/login" not in d.current_url)
        wait_app_ready(driver, 45)
    except TimeoutException as exc:
        error_boxes = driver.find_elements(By.CSS_SELECTOR, "div[role='alert'], div.bg-rose-50")
        err_text = (
            error_boxes[0].text.strip()
            if error_boxes
            else "Tidak ada pesan error terlihat; cek apakah frontend/backend berjalan."
        )
        raise AssertionError(f"Login gagal untuk {email} (tetap di {driver.current_url}): {err_text}") from exc

    if "/login" in driver.current_url:
        raise AssertionError("Sesi ditolak server (401) dan diarahkan kembali ke /login. Cek backend/database.")

    CURRENT_ROLE = role_key


def login_merchant(driver):
    login(driver, MERCHANT_ACCOUNT["email"], MERCHANT_ACCOUNT["password"], role_key="merchant")


def login_student_readonly(driver):
    login(
        driver,
        STUDENT_READONLY_ACCOUNT["email"],
        STUDENT_READONLY_ACCOUNT["password"],
        role_key="mahasiswa",
    )


# ---------------------------------------------------------------------------
# Utilitas halaman Riwayat Pekerja (merchant)
# ---------------------------------------------------------------------------
def open_work_history(driver):
    open_path(driver, WORK_HISTORY_PATH, expected_text="Riwayat Pekerja")
    wait_work_history_loaded(driver)
    ensure_completed_tab(driver)


def wait_work_history_loaded(driver, timeout=DEFAULT_TIMEOUT):
    def loaded(d):
        if d.find_elements(By.CSS_SELECTOR, "div.animate-pulse"):
            return False
        return bool(
            d.find_elements(By.XPATH, "//button[contains(normalize-space(), 'Riwayat Selesai')]")
        )

    try:
        WebDriverWait(driver, timeout).until(loaded)
    except TimeoutException:
        # Server dev sesekali lambat/putus sesaat: muat ulang lalu coba lagi.
        driver.refresh()
        WebDriverWait(driver, timeout).until(loaded)


def ensure_completed_tab(driver):
    tab = WebDriverWait(driver, SHORT_WAIT).until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(normalize-space(), 'Riwayat Selesai')]")
        )
    )
    if "bg-pk-cyan" not in (tab.get_attribute("class") or ""):
        tab.click()
        wait_work_history_loaded(driver)


def worker_card_xpath(student_name):
    return (
        "//main//article[.//p[normalize-space()="
        f"{xpath_literal(student_name)}]]"
    )


def find_worker_card(driver, student_name, timeout=DEFAULT_TIMEOUT):
    return WebDriverWait(driver, timeout).until(
        EC.presence_of_element_located((By.XPATH, worker_card_xpath(student_name)))
    )


def click_worker_action(driver, student_name, labels):
    card = find_worker_card(driver, student_name)
    for label in labels:
        buttons = card.find_elements(
            By.XPATH, f".//button[normalize-space()={xpath_literal(label)}]"
        )
        if buttons:
            button = buttons[0]
            driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", button)
            button.click()
            return
    raise AssertionError(
        f"Tombol {labels} tidak ditemukan pada kartu '{student_name}'. "
        f"Isi kartu: {card.text!r}"
    )


def wait_worker_state(driver, student_name, expected_text, timeout=DEFAULT_TIMEOUT):
    expected = expected_text.lower()

    def condition(d):
        if d.find_elements(By.CSS_SELECTOR, "div.animate-pulse"):
            return False
        cards = d.find_elements(By.XPATH, worker_card_xpath(student_name))
        return any(expected in card.text.lower() for card in cards)

    WebDriverWait(driver, timeout).until(condition)


# ---------------------------------------------------------------------------
# Utilitas modal evaluasi kinerja
# ---------------------------------------------------------------------------
def wait_evaluation_modal(driver, timeout=DEFAULT_TIMEOUT):
    return WebDriverWait(driver, timeout).until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "div[role='dialog'][aria-labelledby='evaluation-modal-title']")
        )
    )


def wait_evaluation_modal_closed(driver, timeout=DEFAULT_TIMEOUT):
    WebDriverWait(driver, timeout).until(
        EC.invisibility_of_element_located(
            (By.CSS_SELECTOR, "div[role='dialog'][aria-labelledby='evaluation-modal-title']")
        )
    )


def select_rating(driver, modal, score):
    button = WebDriverWait(modal, SHORT_WAIT).until(
        EC.element_to_be_clickable(
            (By.CSS_SELECTOR, f"button[role='radio'][aria-label='{score} bintang']")
        )
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", button)
    button.click()
    WebDriverWait(driver, SHORT_WAIT).until(
        lambda d: button.get_attribute("aria-checked") == "true"
    )


def set_react_field(driver, element, value, timeout=SHORT_WAIT):
    """Set nilai textarea React dengan aman terhadap re-render."""
    tag_name = (element.tag_name or "").lower()
    prototype = "HTMLTextAreaElement" if tag_name == "textarea" else "HTMLInputElement"

    def apply_native(current_element):
        driver.execute_script(
            "const el = arguments[0];"
            "const value = arguments[1];"
            f"const setter = Object.getOwnPropertyDescriptor(window.{prototype}.prototype, 'value').set;"
            "setter.call(el, '');"
            "el.dispatchEvent(new Event('input', { bubbles: true }));"
            "setter.call(el, value);"
            "el.dispatchEvent(new Event('input', { bubbles: true }));"
            "el.dispatchEvent(new Event('change', { bubbles: true }));",
            current_element,
            value,
        )

    for _ in range(2):
        try:
            apply_native(element)
            WebDriverWait(driver, 3).until(
                lambda d: element.get_attribute("value") == value
            )
            return
        except (TimeoutException, WebDriverException):
            time.sleep(0.25)

    element.click()
    element.send_keys(Keys.CONTROL, "a")
    element.send_keys(Keys.BACKSPACE)
    element.send_keys(value)
    try:
        WebDriverWait(driver, timeout).until(
            lambda d: element.get_attribute("value") == value
        )
    except TimeoutException as exc:
        actual = (element.get_attribute("value") or "")[:120]
        raise AssertionError(
            f"Gagal mengisi field {tag_name!r}. "
            f"Target {value[:60]!r}..., nilai aktual {actual!r}."
        ) from exc


def set_evaluation_note(driver, modal, note):
    # Beri waktu useEffect modal selesai mengisi nilai awal.
    time.sleep(0.3)
    note_input = modal.find_element(By.ID, "evaluation-note")
    set_react_field(driver, note_input, note)
    assert note_input.get_attribute("value") == note, "Catatan evaluasi tidak terisi utuh."


def click_modal_button(driver, modal, label):
    button = modal.find_element(
        By.XPATH, f".//button[normalize-space()={xpath_literal(label)}]"
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", button)
    button.click()


def wait_notice_contains(driver, needle, timeout=DEFAULT_TIMEOUT):
    needle = needle.lower()

    def condition(d):
        notices = d.find_elements(By.CSS_SELECTOR, "div[role='status']")
        return any(needle in notice.text.lower() for notice in notices)

    return WebDriverWait(driver, timeout).until(condition)


def modal_error_texts(modal):
    return [
        element.text.strip()
        for element in modal.find_elements(By.CSS_SELECTOR, "p.text-rose-600")
        if element.text.strip()
    ]


def open_new_evaluation(driver, student_name):
    open_work_history(driver)
    click_worker_action(driver, student_name, ["Beri Penilaian"])
    return wait_evaluation_modal(driver)


def close_evaluation_modal(driver, modal):
    click_modal_button(driver, modal, "Batal")
    wait_evaluation_modal_closed(driver)


def create_evaluation(driver, student_name, rating, note, action="publish"):
    """Buat evaluasi baru dan simpan sebagai draft atau publish."""
    modal = open_new_evaluation(driver, student_name)
    select_rating(driver, modal, rating)
    set_evaluation_note(driver, modal, note)

    if action == "draft":
        click_modal_button(driver, modal, "Simpan Draft")
        wait_evaluation_modal_closed(driver)
        wait_notice_contains(driver, "draf penilaian kinerja berhasil disimpan")
        wait_worker_state(driver, student_name, "Draf")
    else:
        click_modal_button(driver, modal, "Publikasikan")
        wait_evaluation_modal_closed(driver)
        wait_notice_contains(driver, "penilaian kinerja berhasil dipublikasikan")
        wait_worker_state(driver, student_name, "Terpublikasi")


def wait_student_history_loaded(driver, timeout=DEFAULT_TIMEOUT):
    def loaded(d):
        return (
            not d.find_elements(By.CSS_SELECTOR, "div.animate-pulse")
            and "riwayat kinerja" in body_text(d).lower()
        )

    try:
        WebDriverWait(driver, timeout).until(loaded)
    except TimeoutException:
        driver.refresh()
        WebDriverWait(driver, timeout).until(loaded)


# ---------------------------------------------------------------------------
# Test case implementations
# ---------------------------------------------------------------------------
def tc_wev_001_001_publish_valid_evaluation(driver):
    """TC.WEV.001.001 - Memberikan rating 4 + catatan lalu mempublikasikan."""
    note = "Disiplin, tepat waktu, dan komunikatif selama masa kerja."

    create_evaluation(driver, STUDENT_01, rating=4, note=note, action="publish")

    card = find_worker_card(driver, STUDENT_01)
    card_text = card.text.lower()
    assert "terpublikasi" in card_text, f"Status evaluasi bukan Terpublikasi: {card.text!r}"
    assert note.lower() in card_text, f"Catatan kinerja tidak tampil pada kartu: {card.text!r}"
    print(f"PASS TC.WEV.001.001 ({STUDENT_01})")


def tc_wev_001_002_empty_form_validation(driver):
    """TC.WEV.001.002 - Submit form tanpa rating dan catatan harus ditolak."""
    modal = open_new_evaluation(driver, STUDENT_06)

    click_modal_button(driver, modal, "Publikasikan")

    WebDriverWait(driver, SHORT_WAIT).until(
        lambda d: len(modal_error_texts(modal)) > 0
    )
    errors = " | ".join(modal_error_texts(modal)).lower()
    assert "rating wajib dipilih" in errors, f"Error rating tidak muncul: {errors!r}"
    assert "catatan evaluasi wajib diisi" in errors, f"Error catatan tidak muncul: {errors!r}"
    assert modal.is_displayed(), "Modal seharusnya tetap terbuka saat validasi gagal."

    close_evaluation_modal(driver, modal)

    # Tidak boleh ada evaluasi tersimpan untuk worker ini.
    open_work_history(driver)
    wait_worker_state(driver, STUDENT_06, "Beri Penilaian")
    print("PASS TC.WEV.001.002")


def tc_wev_001_003_empty_note_validation(driver):
    """TC.WEV.001.003 - Rating dipilih tetapi catatan kosong harus ditolak."""
    modal = open_new_evaluation(driver, STUDENT_06)
    select_rating(driver, modal, 5)

    click_modal_button(driver, modal, "Publikasikan")

    WebDriverWait(driver, SHORT_WAIT).until(
        lambda d: any(
            "catatan evaluasi wajib diisi" in text.lower()
            for text in modal_error_texts(modal)
        )
    )
    errors = " | ".join(modal_error_texts(modal)).lower()
    assert "catatan evaluasi wajib diisi" in errors, f"Error catatan tidak muncul: {errors!r}"
    assert "rating wajib dipilih" not in errors, "Error rating tidak seharusnya muncul."
    assert modal.is_displayed(), "Modal seharusnya tetap terbuka saat validasi gagal."

    close_evaluation_modal(driver, modal)
    open_work_history(driver)
    wait_worker_state(driver, STUDENT_06, "Beri Penilaian")
    print("PASS TC.WEV.001.003")


def tc_wev_001_004_save_as_draft(driver):
    """TC.WEV.001.004 - Simpan rating 3 + catatan sebagai Draft."""
    note = "Catatan sementara untuk evaluasi draft kinerja mahasiswa."

    create_evaluation(driver, STUDENT_02, rating=3, note=note, action="draft")

    card = find_worker_card(driver, STUDENT_02)
    card_text = card.text.lower()
    assert "draf" in card_text, f"Status evaluasi bukan Draf: {card.text!r}"
    assert note.lower() in card_text, f"Catatan draft tidak tampil: {card.text!r}"
    print(f"PASS TC.WEV.001.004 ({STUDENT_02})")


def tc_wev_001_005_lower_bound_rating(driver):
    """TC.WEV.001.005 - BVA batas bawah rating skor 1 dapat dipublikasikan."""
    create_evaluation(
        driver,
        STUDENT_03,
        rating=1,
        note="Rating terendah diterima sistem dan penilaian berhasil dipublikasikan.",
        action="publish",
    )

    card = find_worker_card(driver, STUDENT_03)
    assert "terpublikasi" in card.text.lower(), f"Status bukan Terpublikasi: {card.text!r}"
    print(f"PASS TC.WEV.001.005 ({STUDENT_03}, rating=1)")


def tc_wev_001_006_upper_bound_rating(driver):
    """TC.WEV.001.006 - BVA batas atas rating skor 5 dapat dipublikasikan."""
    create_evaluation(
        driver,
        STUDENT_04,
        rating=5,
        note="Rating tertinggi diterima sistem dan penilaian berhasil dipublikasikan.",
        action="publish",
    )

    card = find_worker_card(driver, STUDENT_04)
    assert "terpublikasi" in card.text.lower(), f"Status bukan Terpublikasi: {card.text!r}"
    print(f"PASS TC.WEV.001.006 ({STUDENT_04}, rating=5)")


def tc_wev_001_007_rating_options_range(driver):
    """TC.WEV.001.007 - Opsi rating hanya 1 sampai 5 (tidak ada 0/6)."""
    modal = open_new_evaluation(driver, STUDENT_05)

    radios = modal.find_elements(By.CSS_SELECTOR, "button[role='radio']")
    labels = [radio.get_attribute("aria-label") for radio in radios]
    expected = ["1 bintang", "2 bintang", "3 bintang", "4 bintang", "5 bintang"]

    assert len(radios) == 5, f"Jumlah opsi rating bukan 5: {labels!r}"
    assert labels == expected, f"Opsi rating tidak sesuai 1–5: {labels!r}"
    assert "0 bintang" not in labels, "Ditemukan opsi rating 0."
    assert "6 bintang" not in labels, "Ditemukan opsi rating 6."

    close_evaluation_modal(driver, modal)
    open_work_history(driver)
    wait_worker_state(driver, STUDENT_05, "Beri Penilaian")
    print("PASS TC.WEV.001.007")


def tc_wev_001_008_edit_draft_and_publish(driver):
    """TC.WEV.001.008 - Ubah rating/catatan draft lalu publikasikan."""
    draft_note = "Draft awal yang akan diperbarui sebelum dipublikasikan."
    updated_note = "Perubahan tersimpan: kandidat disiplin, komunikatif, dan cepat beradaptasi."

    create_evaluation(driver, STUDENT_07, rating=3, note=draft_note, action="draft")

    click_worker_action(driver, STUDENT_07, ["Lanjutkan Draf"])
    modal = wait_evaluation_modal(driver)
    assert "ubah penilaian kinerja" in modal.text.lower(), (
        f"Modal edit draft tidak terbuka: {modal.text[:300]!r}"
    )

    select_rating(driver, modal, 4)
    set_evaluation_note(driver, modal, updated_note)
    click_modal_button(driver, modal, "Publikasikan")

    wait_evaluation_modal_closed(driver)
    wait_notice_contains(driver, "penilaian kinerja berhasil diperbarui")
    wait_worker_state(driver, STUDENT_07, "Terpublikasi")

    card = find_worker_card(driver, STUDENT_07)
    card_text = card.text.lower()
    assert "terpublikasi" in card_text, f"Status bukan Terpublikasi: {card.text!r}"
    assert updated_note.lower() in card_text, f"Catatan terbaru tidak tampil: {card.text!r}"
    print(f"PASS TC.WEV.001.008 ({STUDENT_07})")


def tc_wev_002_001_delete_draft(driver):
    """TC.WEV.002.001 - Hapus penilaian yang masih berstatus Draft."""
    draft_note = "Draft yang akan dihapus pada pengujian TUB-176."

    create_evaluation(driver, STUDENT_08, rating=2, note=draft_note, action="draft")

    open_work_history(driver)
    card = find_worker_card(driver, STUDENT_08)
    delete_button = card.find_element(By.CSS_SELECTOR, "button[title='Hapus draf penilaian']")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", delete_button)
    delete_button.click()

    dialog = WebDriverWait(driver, SHORT_WAIT).until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//div[@role='dialog'][.//h2[normalize-space()='Hapus Draf Penilaian?']]",
            )
        )
    )
    assert STUDENT_08 in dialog.text, (
        f"Nama kandidat tidak tampil di modal konfirmasi: {dialog.text!r}"
    )
    dialog.find_element(By.XPATH, ".//button[normalize-space()='Ya, Hapus']").click()

    WebDriverWait(driver, DEFAULT_TIMEOUT).until(
        EC.invisibility_of_element_located(
            (
                By.XPATH,
                "//div[@role='dialog'][.//h2[normalize-space()='Hapus Draf Penilaian?']]",
            )
        )
    )
    wait_notice_contains(driver, "draf penilaian kinerja berhasil dihapus")
    wait_worker_state(driver, STUDENT_08, "Beri Penilaian")

    card = find_worker_card(driver, STUDENT_08)
    assert "belum dinilai" in card.text.lower(), (
        f"Kartu seharusnya kembali Belum dinilai: {card.text!r}"
    )
    print(f"PASS TC.WEV.002.001 ({STUDENT_08})")


def tc_wev_003_001_student_read_only_history(driver):
    """TC.WEV.003.001 - Mahasiswa melihat riwayat kinerja secara read-only."""
    login_student_readonly(driver)
    open_path(driver, STUDENT_HISTORY_PATH, expected_text="Riwayat Kinerja")
    wait_student_history_loaded(driver)

    article = WebDriverWait(driver, DEFAULT_TIMEOUT).until(
        EC.presence_of_element_located(
            (
                By.XPATH,
                "//main//article[.//p[contains(normalize-space(), 'SELENIUM READ ONLY')]]",
            )
        )
    )

    article_text = article.text.lower()
    assert READ_ONLY_NOTE.lower() in article_text, (
        f"Catatan kinerja published tidak tampil: {article.text!r}"
    )
    assert "4/5" in article_text, f"Rating 4/5 tidak tampil: {article.text!r}"
    assert "hanya baca" in article_text, f"Label Hanya baca tidak tampil: {article.text!r}"
    assert "catatan kinerja dari merchant" in article_text, (
        f"Label catatan kinerja tidak tampil: {article.text!r}"
    )

    # Tidak ada tombol edit/hapus untuk mahasiswa.
    forbidden_buttons = []
    for label in ["Ubah", "Hapus", "Edit", "Delete", "Publikasikan", "Simpan"]:
        found = article.find_elements(
            By.XPATH, f".//button[contains(normalize-space(), {xpath_literal(label)})]"
        )
        forbidden_buttons.extend((label, button.text) for button in found)
    assert not forbidden_buttons, (
        f"Ditemukan tombol aksi pada riwayat kinerja mahasiswa (harus read-only): {forbidden_buttons!r}"
    )

    # Tidak boleh ada input/textarea yang memungkinkan perubahan.
    assert not article.find_elements(By.CSS_SELECTOR, "input, textarea, select"), (
        "Riwayat kinerja mahasiswa seharusnya tidak memiliki input yang dapat diubah."
    )
    print(f"PASS TC.WEV.003.001 ({STUDENT_READONLY_ACCOUNT['email']})")


# ---------------------------------------------------------------------------
# Registry test case + fixture pytest
# ---------------------------------------------------------------------------
TEST_CASES = {
    "TC.WEV.001.001": {
        "title": "Membuat dan mempublikasikan rating kinerja valid",
        "type": "Positive",
        "func": tc_wev_001_001_publish_valid_evaluation,
    },
    "TC.WEV.001.002": {
        "title": "Validasi form penilaian kosong (rating dan catatan)",
        "type": "Negative",
        "func": tc_wev_001_002_empty_form_validation,
    },
    "TC.WEV.001.003": {
        "title": "Validasi catatan kinerja kosong",
        "type": "Negative",
        "func": tc_wev_001_003_empty_note_validation,
    },
    "TC.WEV.001.004": {
        "title": "Menyimpan penilaian sebagai Draft",
        "type": "Positive",
        "func": tc_wev_001_004_save_as_draft,
    },
    "TC.WEV.001.005": {
        "title": "BVA batas bawah rating kinerja (Skor 1)",
        "type": "Positive",
        "func": tc_wev_001_005_lower_bound_rating,
    },
    "TC.WEV.001.006": {
        "title": "BVA batas atas rating kinerja (Skor 5)",
        "type": "Positive",
        "func": tc_wev_001_006_upper_bound_rating,
    },
    "TC.WEV.001.007": {
        "title": "Rentang validitas opsi rating hanya 1–5",
        "type": "Positive",
        "func": tc_wev_001_007_rating_options_range,
    },
    "TC.WEV.001.008": {
        "title": "Mengubah penilaian Draft lalu mempublikasikan",
        "type": "Positive",
        "func": tc_wev_001_008_edit_draft_and_publish,
    },
    "TC.WEV.002.001": {
        "title": "Menghapus penilaian yang masih berstatus Draft",
        "type": "Positive",
        "func": tc_wev_002_001_delete_draft,
    },
    "TC.WEV.003.001": {
        "title": "Mahasiswa melihat riwayat kinerja (Read-Only)",
        "type": "Positive",
        "func": tc_wev_003_001_student_read_only_history,
    },
}

CASE_IDS = list(TEST_CASES.keys())


@pytest.fixture(scope="session", autouse=True)
def prepare_performance_data():
    """Siapkan/reset data uji TUB-176 sekali per sesi pytest."""
    seed_performance_data()


@pytest.fixture
def driver():
    """Browser baru untuk setiap test case (pola sama seperti TUB-7/TUB-13)."""
    global CURRENT_ROLE
    CURRENT_ROLE = None
    browser = create_driver()
    try:
        yield browser
    finally:
        time.sleep(1)
        browser.quit()


@pytest.mark.parametrize("case_id", CASE_IDS, ids=CASE_IDS)
def test_tub176_ratingkinerja(driver, case_id):
    case = TEST_CASES[case_id]
    # Semua case merchant memakai akun merchant; case mahasiswa login sendiri.
    if case_id != "TC.WEV.003.001":
        login_merchant(driver)
    case["func"](driver)


def main():
    """Mode manual: jalankan suite lewat pytest (browser baru per test case)."""
    raise SystemExit(pytest.main([__file__, "-v"]))


if __name__ == "__main__":
    main()
