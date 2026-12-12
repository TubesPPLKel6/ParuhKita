import os
import re
import time

from selenium import webdriver
from selenium.common.exceptions import TimeoutException, WebDriverException
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

BASE_URL = os.getenv("PARUHKITA_BASE_URL", "http://localhost:5173").rstrip("/")

MAHASISWA_ACCOUNT = {"email": "mahasiswa@paruhkita.test", "password": "password123"}
ADMIN_ACCOUNT = {"email": "admin@paruhkita.test", "password": "password123"}

RUN_ID = str(int(time.time()))
ACTIVITY_TEXT = f"Aktivitas Selenium {RUN_ID}"
DEFAULT_TIMEOUT = 45
CURRENT_ROLE = None


def resolve_merchant_candidates():
    candidates = []
    seen = set()

    def add(email, password="password123"):
        key = (email.strip().lower(), password)
        if key[0] and key not in seen:
            seen.add(key)
            candidates.append({"email": email.strip(), "password": password})

    env_email = os.getenv("PARUHKITA_MERCHANT_EMAIL")
    if env_email:
        add(env_email, os.getenv("PARUHKITA_MERCHANT_PASSWORD", "password123"))

    skip_dirs = {".git", "node_modules", "vendor", "storage", "venv", ".venv", "__pycache__"}
    seeder_files = []
    for root, dirs, files in os.walk("."):
        dirs[:] = [d for d in dirs if d not in skip_dirs]
        for fname in files:
            if fname.endswith(".php") and "seeder" in fname.lower():
                full_path = os.path.join(root, fname)
                priority = 0 if "worklogbook" in fname.lower() else 1
                seeder_files.append((priority, full_path))

    seeder_files.sort(key=lambda item: item[0])

    prioritized_emails = []
    other_merchant_emails = []
    detected_password = "password123"

    for _, path in seeder_files:
        try:
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()
        except OSError:
            continue

        if "worklogbook" in path.lower():
            pw_match = re.search(r"Hash::make\(\s*['\"]([^'\"]+)['\"]\s*\)", content)
            if pw_match:
                detected_password = pw_match.group(1)

        for match in re.finditer(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", content):
            email = match.group(0)
            lower_email = email.lower()
            if (
                lower_email.startswith("mahasiswa@")
                or lower_email.startswith("admin@")
                or "selenium." in lower_email
                or lower_email == "merchant@paruhkita.test"
            ):
                continue

            context_window = content[max(0, match.start() - 250) : match.end() + 250].lower()
            if "kopi" in context_window or "sela" in context_window or "worklogbook" in path.lower():
                prioritized_emails.append((email, detected_password))
            else:
                other_merchant_emails.append((email, detected_password))

    for email, pw in prioritized_emails + other_merchant_emails:
        add(email, pw)

    for fallback in [
        "kopisela@paruhkita.test",
        "merchant.kopisela@paruhkita.test",
        "kopi.sela@paruhkita.test",
        "merchant2@paruhkita.test",
        "merchant@paruhkita.test",
    ]:
        add(fallback, detected_password)

    return candidates


def create_driver():
    driver = webdriver.Chrome()
    driver.maximize_window()
    return driver


def pause(sec=1.2):
    time.sleep(sec)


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


def wait_app_ready(driver, timeout=30):
    return wait_body_not_contains(driver, "memuat data...", timeout)


def spa_go(driver, path):
    driver.execute_script(
        "window.history.pushState({}, '', arguments[0]);"
        "window.dispatchEvent(new PopStateEvent('popstate'));",
        path,
    )


def spa_open(driver, path, timeout=DEFAULT_TIMEOUT):
    if current_path(driver) == path:
        pause(0.8)
        return
    spa_go(driver, path)
    WebDriverWait(driver, timeout).until(lambda d: current_path(d) == path)
    pause(1.0)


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
    pause(0.8)


def login(driver, email, password, role_key=None):
    global CURRENT_ROLE
    if role_key and CURRENT_ROLE == role_key and "/login" not in driver.current_url:
        return

    clear_session(driver)

    email_input = wait_for_login_form(driver)
    password_input = driver.find_element(By.CSS_SELECTOR, "input[type='password']")

    email_input.clear()
    pause(0.4)
    email_input.send_keys(email)
    pause(0.6)
    password_input.clear()
    pause(0.3)
    password_input.send_keys(password)
    pause(0.8)

    WebDriverWait(driver, 10).until(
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
    pause(1.2)


def open_student_logbook(driver):
    login(driver, MAHASISWA_ACCOUNT["email"], MAHASISWA_ACCOUNT["password"], role_key="mahasiswa")
    spa_open(driver, "/logbook-kerja")
    wait_app_ready(driver, 30)
    wait_body_contains(driver, "logbook kerja", 20)
    wait_body_not_contains(driver, "memuat riwayat logbook...", 30)
    pause(1.0)


def open_merchant_logbook(driver):
    global CURRENT_ROLE
    candidates = resolve_merchant_candidates()
    last_err = None

    for idx, acc in enumerate(candidates):
        try:
            CURRENT_ROLE = None
            login(driver, acc["email"], acc["password"], role_key=f"merchant:{acc['email']}")
            spa_open(driver, "/merchant/logbook-kerja")
            wait_app_ready(driver, 30)
            wait_body_contains(driver, "tinjau & verifikasi logbook", 20)
            wait_body_not_contains(driver, "memuat logbook mahasiswa...", 30)
            pause(1.0)

            page = body_text(driver).lower()
            if ACTIVITY_TEXT.lower() in page or "kopi sela" in page or idx == len(candidates) - 1:
                print(f"  Login merchant berhasil: {acc['email']}")
                return
        except (AssertionError, TimeoutException) as exc:
            last_err = exc
            continue

    raise AssertionError(f"Gagal menemukan akun merchant Kopi Sela dari kandidat {candidates}: {last_err}")


def find_student_row_by_activity(driver, activity_text, timeout=20):
    return WebDriverWait(driver, timeout).until(
        EC.presence_of_element_located((By.XPATH, f"//tr[.//*[contains(normalize-space(.), \"{activity_text}\")]]"))
    )


def find_merchant_card_by_activity(driver, activity_text, timeout=30):
    return WebDriverWait(driver, timeout).until(
        EC.presence_of_element_located(
            (By.XPATH, f"//article[.//*[contains(normalize-space(.), \"{activity_text}\")]]")
        )
    )


def set_react_input_value(driver, element, iso_value):
    driver.execute_script(
        "const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;"
        "setter.call(arguments[0], arguments[1]);"
        "arguments[0].dispatchEvent(new Event('input', { bubbles: true }));"
        "arguments[0].dispatchEvent(new Event('change', { bubbles: true }));",
        element,
        iso_value,
    )


def open_logbook_form(driver):
    if driver.find_elements(By.ID, "logbook-date"):
        return
    buttons = WebDriverWait(driver, 15).until(
        lambda d: [
            b for b in d.find_elements(By.XPATH, "//button[contains(normalize-space(.), 'Tambah Logbook Harian')]")
            if b.is_displayed()
        ]
    )
    add_btn = buttons[0]
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", add_btn)
    pause(0.5)
    try:
        add_btn.click()
    except WebDriverException:
        driver.execute_script("arguments[0].click();", add_btn)

    pause(0.5)
    if not driver.find_elements(By.ID, "logbook-date"):
        driver.execute_script("arguments[0].click();", add_btn)

    WebDriverWait(driver, 15).until(EC.visibility_of_element_located((By.ID, "logbook-date")))
    pause(1.0)


def fill_logbook_form(driver, date_keys, iso_date, start_keys, iso_start, end_keys, iso_end, description):
    date_input = WebDriverWait(driver, 10).until(EC.element_to_be_clickable((By.ID, "logbook-date")))
    date_input.click()
    date_input.send_keys(Keys.LEFT, Keys.LEFT, date_keys)
    if not date_input.get_attribute("value"):
        set_react_input_value(driver, date_input, iso_date)
    pause(0.8)

    start_input = driver.find_element(By.ID, "logbook-start")
    start_input.click()
    start_input.send_keys(Keys.LEFT, start_keys)
    if not start_input.get_attribute("value"):
        set_react_input_value(driver, start_input, iso_start)
    pause(0.6)

    end_input = driver.find_element(By.ID, "logbook-end")
    end_input.click()
    end_input.send_keys(Keys.LEFT, end_keys)
    if not end_input.get_attribute("value"):
        set_react_input_value(driver, end_input, iso_end)
    pause(0.6)

    desc_input = driver.find_element(By.ID, "logbook-description")
    desc_input.clear()
    pause(0.3)
    desc_input.send_keys(description)
    pause(1.0)


def submit_logbook_form(driver):
    submit_btn = WebDriverWait(driver, 10).until(
        EC.element_to_be_clickable((By.XPATH, "//form//button[@type='submit' and contains(normalize-space(.), 'Simpan Logbook')]"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", submit_btn)
    pause(0.4)
    try:
        submit_btn.click()
    except WebDriverException:
        driver.execute_script("arguments[0].click();", submit_btn)


def tc_lbk_001_mahasiswa_view_logbook(driver):
    print("Running TC.LBK.001: Mahasiswa melihat halaman logbook kerja")
    open_student_logbook(driver)

    text = body_text(driver).lower()
    assert "logbook kerja" in text, "Judul halaman Logbook Kerja tidak ditemukan."
    assert "riwayat logbook" in text, "Bagian Riwayat Logbook tidak ditemukan."
    assert "tambah logbook harian" in text, "Tombol Tambah Logbook Harian tidak ditemukan."
    assert "aktif" in text, "Status pekerjaan aktif/lamaran diterima tidak terlihat di halaman logbook."

    table = WebDriverWait(driver, 15).until(
        EC.presence_of_element_located((By.XPATH, "//table//th[normalize-space()='Aktivitas']/ancestor::table"))
    )
    assert table.is_displayed(), "Tabel riwayat logbook tidak terlihat."
    pause(1.2)
    print("PASS TC.LBK.001")


def tc_lbk_002_validation_empty_form_negative(driver):
    print("Running TC.LBK.002: Validasi form logbook kosong")
    open_student_logbook(driver)
    open_logbook_form(driver)

    date_input = driver.find_element(By.ID, "logbook-date")
    desc_input = driver.find_element(By.ID, "logbook-description")
    date_input.clear()
    set_react_input_value(driver, date_input, "")
    pause(0.3)
    desc_input.clear()
    pause(0.6)

    submit_logbook_form(driver)
    pause(1.0)

    date_field = WebDriverWait(driver, 10).until(EC.visibility_of_element_located((By.ID, "logbook-date")))
    assert date_field.is_displayed(), "Modal form logbook seharusnya tetap terbuka saat input kosong."
    wait_body_contains(driver, "tanggal kerja wajib diisi", 10)
    wait_body_contains(driver, "uraian aktivitas minimal 10 karakter", 10)
    pause(1.2)

    close_btns = driver.find_elements(
        By.XPATH, "//button[normalize-space()='Batal' or @aria-label='Tutup' or @aria-label='Tutup modal']"
    )
    for btn in close_btns:
        if btn.is_displayed():
            driver.execute_script("arguments[0].click();", btn)
            break
    WebDriverWait(driver, 10).until(EC.invisibility_of_element_located((By.ID, "logbook-date")))
    pause(0.8)
    print("PASS TC.LBK.002")


def tc_lbk_003_mahasiswa_create_logbook(driver):
    print("Running TC.LBK.003: Mahasiswa menambah logbook harian")
    open_student_logbook(driver)
    open_logbook_form(driver)

    fill_logbook_form(
        driver,
        date_keys="12112026",
        iso_date="2026-12-11",
        start_keys="0900",
        iso_start="09:00",
        end_keys="1300",
        iso_end="13:00",
        description=ACTIVITY_TEXT,
    )
    submit_logbook_form(driver)

    wait_body_contains(driver, "berhasil", 20)
    WebDriverWait(driver, 20).until(
        EC.invisibility_of_element_located((By.ID, "logbook-date"))
    )
    wait_body_contains(driver, ACTIVITY_TEXT, 25)
    pause(1.2)

    row = find_student_row_by_activity(driver, ACTIVITY_TEXT, 20)
    row_text = row.text.lower()
    assert "menunggu verifikasi" in row_text, f"Status logbook baru bukan 'Menunggu Verifikasi'. Isi baris: {row_text}"
    pause(1.2)
    print("PASS TC.LBK.003")


def tc_lbk_004_merchant_verify_and_student_check(driver):
    print("Running TC.LBK.004: Merchant verifikasi logbook dan mahasiswa melihat status terverifikasi")
    open_merchant_logbook(driver)

    card = find_merchant_card_by_activity(driver, ACTIVITY_TEXT, 30)
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", card)
    pause(1.0)
    card_text = card.text.lower()
    assert "budi" in card_text, "Kartu logbook bukan milik mahasiswa uji (Budi)."
    assert "menunggu verifikasi" in card_text or "perlu revisi" in card_text, "Status awal logbook tidak sesuai untuk diverifikasi."

    verify_btn = card.find_element(By.XPATH, ".//button[contains(normalize-space(.), 'Setujui / Verifikasi')]")
    driver.execute_script("arguments[0].click();", verify_btn)
    WebDriverWait(driver, 15).until(EC.visibility_of_element_located((By.ID, "verify-logbook-title")))
    pause(1.0)

    note_input = WebDriverWait(driver, 10).until(EC.element_to_be_clickable((By.ID, "verify-note")))
    note_input.clear()
    pause(0.2)
    note_input.send_keys("Aktivitas sudah sesuai dan diverifikasi lewat Selenium.")
    pause(0.9)

    submit_verify = WebDriverWait(driver, 10).until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[@type='submit' and contains(normalize-space(.), 'Verifikasi Logbook')]")
        )
    )
    driver.execute_script("arguments[0].click();", submit_verify)

    WebDriverWait(driver, 20).until(EC.invisibility_of_element_located((By.ID, "verify-logbook-title")))
    wait_body_contains(driver, "diverifikasi", 25)
    wait_body_not_contains(driver, "memverifikasi...", 20)
    pause(1.2)

    open_student_logbook(driver)
    wait_body_contains(driver, ACTIVITY_TEXT, 25)
    row = find_student_row_by_activity(driver, ACTIVITY_TEXT, 20)
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", row)
    pause(1.0)
    row_text = row.text.lower()
    assert "terverifikasi" in row_text, f"Status logbook belum berubah menjadi Terverifikasi. Isi baris: {row_text}"
    pause(1.5)
    print("PASS TC.LBK.004")


def main():
    driver = create_driver()
    try:
        tc_lbk_001_mahasiswa_view_logbook(driver)
        tc_lbk_002_validation_empty_form_negative(driver)
        tc_lbk_003_mahasiswa_create_logbook(driver)
        tc_lbk_004_merchant_verify_and_student_check(driver)
        print("=== SEMUA TEST LOGBOOK SELESAI: PASS ===")
    finally:
        time.sleep(2)
        driver.quit()


if __name__ == "__main__":
    main()