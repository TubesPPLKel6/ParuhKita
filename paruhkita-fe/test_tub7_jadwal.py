"""
Selenium E2E Test Suite - Fitur Menjadwalkan Wawancara (PBI-7)
================================================================

Mencakup 10 test case:

  TC.TUB7.001.001  Positive / EP Valid          - Buat jadwal wawancara valid
  TC.TUB7.001.002  Negative / EP Invalid        - Submit form kosong
  TC.TUB7.001.003  Positive / State Transition  - Reschedule jadwal dari kartu
  TC.TUB7.001.004  Positive / Navigasi          - Tombol Batal pada pop-up
  TC.TUB7.001.005  Negative / System Validation - Jadwal bentrok
  TC.TUB7.001.006  Positive / BVA Batas Bawah   - Opsi jam paling awal (09:00)
  TC.TUB7.001.007  Positive / BVA Batas Atas    - Opsi jam paling akhir (20:00)
  TC.TUB7.001.008  Positive / UI Verification   - Tidak ada opsi di luar jam kerja
  TC.TUB7.002.001  Positive / Student Portal    - Mahasiswa melihat kartu jadwal
  TC.TUB7.002.002  Positive / Security Constraint - Dokumen masukan read-only

Cara menjalankan (buka pop-up Microsoft Edge otomatis):
    pytest test_tub7_jadwal.py -v

Prasyarat:
    - Backend  : php artisan serve   (http://127.0.0.1:8000)
    - Frontend : npm run dev         (http://localhost:5173)
    - pip install selenium pytest

Catatan adaptasi terhadap kondisi aplikasi saat ini:
    - Tanggal data uji "14 Okt 2026" sudah lewat, sehingga dipakai tanggal
      equivalen yang masih akan datang (default: 25 Nov 2026).
    - Field "Jenis Agenda" tidak ada di UI. Jenis wawancara diturunkan dari
      lokasi: http(s) => Online, selain itu => Tatap Muka.
    - Tombol simpan berlabel "Buat jadwal" / "Ubah jadwal" (bukan "Simpan").
    - Field wajib "Ketersediaan jadwal" ikut diisi pada langkah pengisian form.
    - Dropdown waktu saat ini berisi 08:00-19:30 (slot terakhir 19.30-20.00),
      sehingga batas atas divalidasi terhadap slot terakhir yang tersedia.
"""

from __future__ import annotations

import os
import shutil
import sqlite3
import subprocess
import sys
import urllib.request
from datetime import date, timedelta
from pathlib import Path

import pytest
from selenium import webdriver
from selenium.common.exceptions import (
    NoSuchElementException,
    TimeoutException,
)
from selenium.webdriver.common.by import By
from selenium.webdriver.edge.options import Options as EdgeOptions
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

# ---------------------------------------------------------------------------
# Konfigurasi
# ---------------------------------------------------------------------------
ROOT_DIR = Path(__file__).resolve().parent.parent
API_DIR = ROOT_DIR / "paruhkita-api"
DB_PATH = API_DIR / "database" / "database.sqlite"

BASE_URL = os.getenv("PK_BASE_URL", "http://localhost:5173").rstrip("/")
WAIT_SECONDS = int(os.getenv("PK_WAIT", "20"))

MERCHANT_EMAIL = "merchant@paruhkita.test"
MERCHANT_PASSWORD = "password123"

NADIA_EMAIL = "nadia@paruhkita.test"
RAKA_EMAIL = "raka@paruhkita.test"
STUDENT_PASSWORD = "password123"

CANDIDATE = "Nadia Aulia"
LOCATION = "google.com"
AGENDA_LABEL = "Wawancara Tatap Muka"

# Tanggal uji: pakai 25 Nov 2026 (Rabu) selama masih di masa depan,
# jika tidak, geser otomatis agar tetap tervalidasi di "Jadwal Mendatang".
_TARGET_DEFAULT = date(2026, 11, 25)
TARGET_DATE = _TARGET_DEFAULT if _TARGET_DEFAULT > date.today() else date.today() + timedelta(days=14)
RESCHEDULE_DATE = TARGET_DATE + timedelta(days=1)
BOUND_LOW_DATE = TARGET_DATE + timedelta(days=2)
BOUND_HIGH_DATE = TARGET_DATE + timedelta(days=3)

DAY_NAMES = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
MONTH_NAMES = {1: "Jan", 2: "Feb", 3: "Mar", 4: "Apr", 5: "Mei", 6: "Jun",
               7: "Jul", 8: "Agu", 9: "Sep", 10: "Okt", 11: "Nov", 12: "Des"}

EN_DASH = "\u2013"

# ---------------------------------------------------------------------------
# Util tanggal / teks
# ---------------------------------------------------------------------------


def date_label(value: date) -> str:
    """Format label tanggal seperti backend: 'Rabu, 25 Nov 2026'."""
    return f"{DAY_NAMES[value.weekday()]}, {value.day} {MONTH_NAMES[value.month]} {value.year}"


def time_label(start: str, end: str) -> str:
    """Format label waktu pada kartu jadwal: '16:00 - 16:30 WIB'."""
    return f"{start} {EN_DASH} {end} WIB"


def normalize(text: str) -> str:
    return " ".join((text or "").split())


def body_text(driver) -> str:
    return normalize(driver.find_element(By.TAG_NAME, "body").text)


# ---------------------------------------------------------------------------
# Util database (SQLite)
# ---------------------------------------------------------------------------


def db_query(sql: str, params=()):
    with sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True, timeout=15) as con:
        con.row_factory = sqlite3.Row
        return [dict(row) for row in con.execute(sql, params).fetchall()]


def db_execute(sql: str, params=()) -> int:
    with sqlite3.connect(DB_PATH, timeout=15) as con:
        cursor = con.execute(sql, params)
        con.commit()
        return cursor.rowcount


_SCHEDULE_SELECT = """
    SELECT s.id, s.scheduled_date, substr(s.start_time, 1, 5) AS start_time,
           substr(s.end_time, 1, 5) AS end_time, s.location, s.status
    FROM interview_schedules s
    JOIN job_applications a ON a.id = s.job_application_id
    JOIN users u ON u.id = a.user_id
"""


def schedules_of(email: str, date_iso: str | None = None, start: str | None = None):
    sql = _SCHEDULE_SELECT + " WHERE u.email = ?"
    params: list = [email]
    if date_iso:
        sql += " AND date(s.scheduled_date) = ?"
        params.append(date_iso)
    if start:
        sql += " AND substr(s.start_time, 1, 5) = ?"
        params.append(start)
    sql += " ORDER BY s.scheduled_date, s.start_time"
    return db_query(sql, tuple(params))


def count_schedules(email: str, date_iso: str | None = None, start: str | None = None) -> int:
    return len(schedules_of(email, date_iso, start))


def delete_schedules(email: str, date_iso: str, start: str | None = None) -> int:
    sql = """
        DELETE FROM interview_schedules
        WHERE id IN (
            SELECT s.id
            FROM interview_schedules s
            JOIN job_applications a ON a.id = s.job_application_id
            JOIN users u ON u.id = a.user_id
            WHERE u.email = ? AND date(s.scheduled_date) = ?
    """
    params: list = [email, date_iso]
    if start:
        sql += " AND substr(s.start_time, 1, 5) = ?"
        params.append(start)
    sql += ")"
    return db_execute(sql, tuple(params))


def latest_upcoming_schedule(email: str):
    rows = db_query(
        _SCHEDULE_SELECT
        + """
        WHERE u.email = ?
          AND s.status != 'dibatalkan'
          AND date(s.scheduled_date) >= date('now', 'localtime')
        ORDER BY s.scheduled_date DESC, s.start_time DESC
        LIMIT 1
        """,
        (email,),
    )
    return rows[0] if rows else None


def baseline_schedule(email: str, exclude_dates=()):
    """Ambil jadwal existing (selain tanggal uji) untuk skenario bentrok."""
    sql = _SCHEDULE_SELECT + """
        WHERE u.email = ?
          AND s.status != 'dibatalkan'
          AND date(s.scheduled_date) >= date('now', 'localtime')
    """
    params: list = [email]
    if exclude_dates:
        placeholders = ",".join("?" for _ in exclude_dates)
        sql += f" AND date(s.scheduled_date) NOT IN ({placeholders})"
        params.extend(exclude_dates)
    sql += " ORDER BY s.scheduled_date, s.start_time LIMIT 1"
    rows = db_query(sql, tuple(params))
    return rows[0] if rows else None


def application_id_of(email: str, job_title: str | None = None):
    sql = """
        SELECT a.id, j.title
        FROM job_applications a
        JOIN users u ON u.id = a.user_id
        JOIN job_posts j ON j.id = a.job_post_id
        WHERE u.email = ?
    """
    params: list = [email]
    if job_title:
        sql += " AND j.title = ?"
        params.append(job_title)
    sql += " ORDER BY a.created_at ASC LIMIT 1"
    rows = db_query(sql, tuple(params))
    return rows[0]["id"] if rows else None


def application_with_final_report():
    rows = db_query(
        """
        SELECT a.id, u.email, j.title
        FROM application_feedback_reports r
        JOIN job_applications a ON a.id = r.job_application_id
        JOIN users u ON u.id = a.user_id
        JOIN job_posts j ON j.id = a.job_post_id
        WHERE r.status = 'final'
        ORDER BY a.id
        LIMIT 1
        """
    )
    return rows[0] if rows else None


# ---------------------------------------------------------------------------
# Fixture environment
# ---------------------------------------------------------------------------


def _run_artisan(args):
    php = shutil.which("php") or "php"
    result = subprocess.run(
        [php, "artisan", *args],
        cwd=str(API_DIR),
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        raise RuntimeError(
            f"Gagal menjalankan 'php artisan {' '.join(args)}':\n"
            f"{result.stdout}\n{result.stderr}"
        )
    return result.stdout.strip()


@pytest.fixture(scope="session", autouse=True)
def prepare_environment():
    """Pastikan aplikasi berjalan dan data fixture tersedia."""
    if not DB_PATH.exists():
        pytest.exit(f"Database tidak ditemukan: {DB_PATH}", returncode=1)

    # Frontend harus hidup (backend dicek lewat proses login).
    try:
        with urllib.request.urlopen(BASE_URL, timeout=10) as response:
            if response.status >= 500:
                raise RuntimeError(f"HTTP {response.status}")
    except Exception as exc:  # noqa: BLE001
        pytest.exit(
            f"Frontend tidak dapat diakses di {BASE_URL} ({exc}).\n"
            "Jalankan 'npm run dev' di folder paruhkita-fe dan "
            "'php artisan serve' di folder paruhkita-api terlebih dahulu.",
            returncode=1,
        )

    # Fixture akun merchant & kandidat Nadia Aulia.
    if not db_query("SELECT 1 FROM users WHERE email = ?", (MERCHANT_EMAIL,)):
        _run_artisan(["db:seed", "--force"])
    if not db_query("SELECT 1 FROM users WHERE email = ?", (NADIA_EMAIL,)):
        _run_artisan(["db:seed", "--class=InterviewScheduleSeeder", "--force"])

    # Fixture dokumen masukan (feedback report) untuk halaman read-only.
    if not db_query("SELECT 1 FROM application_feedback_reports WHERE status = 'final'"):
        _run_artisan(["db:seed", "--class=CandidateFlowSeeder", "--force"])

    # Sisa jadwal uji dari run sebelumnya dibersihkan agar idempotent.
    for day in (TARGET_DATE, RESCHEDULE_DATE, BOUND_LOW_DATE, BOUND_HIGH_DATE):
        delete_schedules(NADIA_EMAIL, day.isoformat())


@pytest.fixture
def driver():
    """Buka satu jendela Microsoft Edge untuk setiap test case."""
    options = EdgeOptions()
    options.add_argument("--start-maximized")
    options.add_argument("--window-size=1440,950")
    options.add_argument("--no-first-run")
    options.add_argument("--disable-search-engine-choice-screen")
    options.add_argument("--disable-features=msEdgeSidebarV2")
    options.add_experimental_option("excludeSwitches", ["enable-automation"])

    browser = webdriver.Edge(options=options)
    browser.set_page_load_timeout(60)
    try:
        yield browser
    finally:
        browser.quit()


# ---------------------------------------------------------------------------
# Util Selenium
# ---------------------------------------------------------------------------


def wait_click(driver, xpath: str, timeout: int = WAIT_SECONDS):
    element = WebDriverWait(driver, timeout).until(EC.element_to_be_clickable((By.XPATH, xpath)))
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", element)
    element.click()
    return element


def login(driver, email: str, password: str, expected_path: str):
    wait = WebDriverWait(driver, WAIT_SECONDS)
    driver.get(f"{BASE_URL}/login")
    driver.execute_script("window.localStorage.clear(); window.sessionStorage.clear();")
    driver.get(f"{BASE_URL}/login")

    email_input = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[type='email']")))
    password_input = driver.find_element(By.CSS_SELECTOR, "input[type='password']")
    email_input.clear()
    email_input.send_keys(email)
    password_input.clear()
    password_input.send_keys(password)
    driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()

    wait.until(EC.url_contains(expected_path))


def open_merchant_schedule_page(driver):
    login(driver, MERCHANT_EMAIL, MERCHANT_PASSWORD, "/merchant/dashboard")
    wait_click(driver, "//aside//button[normalize-space()='Jadwal']")
    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located(
            (By.XPATH, "//h1[contains(normalize-space(), 'Jadwal Seleksi')]")
        )
    )


MODAL_CREATE_TITLE = "Tambah jadwal wawancara"
MODAL_EDIT_TITLE = "Ubah jadwal wawancara"


def modal_is_open(driver, title: str) -> bool:
    return bool(driver.find_elements(By.XPATH, f"//h2[normalize-space()='{title}']"))


def wait_modal(driver, title: str):
    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.visibility_of_element_located((By.XPATH, f"//h2[normalize-space()='{title}']"))
    )


def wait_modal_closed(driver, title: str):
    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.invisibility_of_element_located((By.XPATH, f"//h2[normalize-space()='{title}']"))
    )


def open_create_modal(driver):
    wait_click(driver, "(//button[contains(., 'Buat Jadwal Baru')])[1]")
    wait_modal(driver, MODAL_CREATE_TITLE)


def set_react_value(driver, element, value: str):
    driver.execute_script(
        """
        const el = arguments[0];
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype, 'value'
        ).set;
        setter.call(el, arguments[1]);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        """,
        element,
        value,
    )


def select_candidate(driver, name: str = CANDIDATE) -> str:
    select_element = WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located((By.ID, "kandidat"))
    )
    WebDriverWait(driver, WAIT_SECONDS).until(
        lambda d: len(Select(d.find_element(By.ID, "kandidat")).options) > 1
    )

    select = Select(select_element)
    for option in select.options:
        if name.lower() in option.text.lower():
            select.select_by_visible_text(option.text)
            return option.text
    raise AssertionError(f"Kandidat '{name}' tidak ditemukan pada dropdown.")


def select_availability(driver, keyword: str = "Rabu") -> str:
    WebDriverWait(driver, WAIT_SECONDS).until(
        lambda d: d.find_element(By.ID, "ketersediaan").is_enabled()
    )
    select = Select(driver.find_element(By.ID, "ketersediaan"))
    for option in select.options:
        if keyword.lower() in option.text.lower():
            select.select_by_visible_text(option.text)
            return option.text
    # fallback: opsi pertama yang valid
    for option in select.options:
        if option.get_attribute("value"):
            select.select_by_visible_text(option.text)
            return option.text
    raise AssertionError("Tidak ada opsi ketersediaan jadwal.")


def set_date(driver, value: date):
    element = driver.find_element(By.ID, "tanggal")
    set_react_value(driver, element, value.isoformat())
    WebDriverWait(driver, 5).until(
        lambda d: d.find_element(By.ID, "tanggal").get_attribute("value") == value.isoformat()
    )


def time_option_values(driver):
    return [option.get_attribute("value") for option in Select(driver.find_element(By.ID, "waktu")).options
            if option.get_attribute("value")]


def set_time(driver, value: str):
    Select(driver.find_element(By.ID, "waktu")).select_by_value(value)


def set_location(driver, value: str):
    element = driver.find_element(By.ID, "lokasi")
    element.clear()
    element.send_keys(value)
    WebDriverWait(driver, 5).until(
        lambda d: d.find_element(By.ID, "lokasi").get_attribute("value") == value
    )


def submit_modal(driver):
    wait_click(driver, "//form//button[@type='submit']")


def fill_create_form(driver, scheduled_date: date, start_time: str, location: str = LOCATION):
    select_candidate(driver)
    select_availability(driver)
    set_date(driver, scheduled_date)
    set_time(driver, start_time)
    set_location(driver, location)


def upcoming_row_xpath(label: str, candidate: str = CANDIDATE) -> str:
    return (
        "//section[.//h2[normalize-space()='Jadwal Mendatang']]"
        "//div[contains(@class,'md:flex-row')]"
        f"[.//*[contains(normalize-space(), '{candidate}')]]"
        f"[contains(normalize-space(), '{label}')]"
    )


def find_upcoming_row(driver, label: str, timeout: int = WAIT_SECONDS):
    return WebDriverWait(driver, timeout).until(
        EC.presence_of_element_located((By.XPATH, upcoming_row_xpath(label)))
    )


def create_schedule_via_ui(driver, scheduled_date: date, start_time: str, location: str = LOCATION):
    open_create_modal(driver)
    fill_create_form(driver, scheduled_date, start_time, location)
    submit_modal(driver)
    wait_modal_closed(driver, MODAL_CREATE_TITLE)
    return find_upcoming_row(driver, date_label(scheduled_date))


def ensure_schedule(driver, scheduled_date: date, start_time: str):
    """Pastikan jadwal uji tersedia (dipakai oleh skenario reschedule)."""
    if count_schedules(NADIA_EMAIL, scheduled_date.isoformat(), start_time) == 0:
        delete_schedules(NADIA_EMAIL, scheduled_date.isoformat(), start_time)
        create_schedule_via_ui(driver, scheduled_date, start_time)
    return find_upcoming_row(driver, date_label(scheduled_date))


# ---------------------------------------------------------------------------
# Test case: Merchant
# ---------------------------------------------------------------------------


def tc_001_create_schedule(driver):
    open_merchant_schedule_page(driver)

    delete_schedules(NADIA_EMAIL, TARGET_DATE.isoformat(), "16:00")
    open_create_modal(driver)
    fill_create_form(driver, TARGET_DATE, "16:00")
    submit_modal(driver)
    wait_modal_closed(driver, MODAL_CREATE_TITLE)

    row = find_upcoming_row(driver, date_label(TARGET_DATE))
    text = normalize(row.text)

    assert "Mulai Penilaian" in text, f"Tombol 'Mulai Penilaian' tidak ada pada baris: {text}"
    assert time_label("16:00", "16:30") in text, f"Waktu jadwal salah: {text}"
    assert LOCATION in text, f"Lokasi/link tidak tampil: {text}"
    assert AGENDA_LABEL in text, f"Jenis agenda tidak sesuai: {text}"
    assert count_schedules(NADIA_EMAIL, TARGET_DATE.isoformat(), "16:00") == 1, \
        "Data jadwal tidak tersimpan tepat satu baris di database."


def tc_002_empty_form_validation(driver):
    open_merchant_schedule_page(driver)

    before = count_schedules(NADIA_EMAIL)
    open_create_modal(driver)

    values = {
        "kandidat": driver.find_element(By.ID, "kandidat").get_attribute("value"),
        "ketersediaan": driver.find_element(By.ID, "ketersediaan").get_attribute("value"),
        "tanggal": driver.find_element(By.ID, "tanggal").get_attribute("value"),
        "waktu": driver.find_element(By.ID, "waktu").get_attribute("value"),
        "lokasi": driver.find_element(By.ID, "lokasi").get_attribute("value"),
    }
    assert all(not value for value in values.values()), f"Form tidak kosong: {values}"

    submit_modal(driver)
    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located((By.XPATH, "//form//p[contains(., 'wajib')]"))
    )

    assert modal_is_open(driver, MODAL_CREATE_TITLE), "Pop-up seharusnya tetap terbuka."
    text = body_text(driver)
    for message in [
        "Nama kandidat wajib dipilih.",
        "Ketersediaan jadwal wajib dipilih.",
        "Tanggal seleksi wajib diisi.",
        "Waktu seleksi wajib dipilih.",
        "Lokasi atau link pertemuan wajib diisi.",
    ]:
        assert message in text, f"Pesan validasi tidak muncul: {message}"

    assert count_schedules(NADIA_EMAIL) == before, "Data seharusnya tidak tersimpan."


def tc_003_reschedule(driver):
    open_merchant_schedule_page(driver)
    ensure_schedule(driver, TARGET_DATE, "16:00")

    old_row = find_upcoming_row(driver, date_label(TARGET_DATE))
    old_text = normalize(old_row.text)
    assert time_label("16:00", "16:30") in old_text, f"Jadwal awal tidak sesuai: {old_text}"

    old_row.find_element(By.XPATH, ".//button[normalize-space()='Reschedule']").click()
    wait_modal(driver, MODAL_EDIT_TITLE)

    set_date(driver, RESCHEDULE_DATE)
    set_time(driver, "10:00")
    submit_modal(driver)
    wait_modal_closed(driver, MODAL_EDIT_TITLE)

    new_row = find_upcoming_row(driver, date_label(RESCHEDULE_DATE))
    new_text = normalize(new_row.text)
    assert time_label("10:00", "10:30") in new_text, f"Waktu belum terupdate: {new_text}"
    assert not driver.find_elements(By.XPATH, upcoming_row_xpath(date_label(TARGET_DATE))), \
        "Kartu jadwal lama masih tampil setelah reschedule."

    assert count_schedules(NADIA_EMAIL, TARGET_DATE.isoformat(), "16:00") == 0
    assert count_schedules(NADIA_EMAIL, RESCHEDULE_DATE.isoformat(), "10:00") == 1


def tc_004_cancel_form(driver):
    open_merchant_schedule_page(driver)

    before = count_schedules(NADIA_EMAIL)
    open_create_modal(driver)
    select_candidate(driver)
    set_location(driver, "Data Acak")

    wait_click(driver, "//form//button[normalize-space()='Batal']")
    wait_modal_closed(driver, MODAL_CREATE_TITLE)

    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located(
            (By.XPATH, "//h1[contains(normalize-space(), 'Jadwal Seleksi')]")
        )
    )
    assert count_schedules(NADIA_EMAIL) == before, "Data seharusnya tidak tersimpan setelah Batal."


def tc_005_conflict_schedule(driver):
    open_merchant_schedule_page(driver)

    conflict = baseline_schedule(
        NADIA_EMAIL,
        exclude_dates=(
            TARGET_DATE.isoformat(),
            RESCHEDULE_DATE.isoformat(),
            BOUND_LOW_DATE.isoformat(),
            BOUND_HIGH_DATE.isoformat(),
        ),
    )
    if conflict is None:
        create_schedule_via_ui(driver, TARGET_DATE + timedelta(days=5), "11:00")
        conflict = baseline_schedule(NADIA_EMAIL)

    conflict_date = date.fromisoformat(str(conflict["scheduled_date"])[:10])
    conflict_start = conflict["start_time"]
    before = count_schedules(NADIA_EMAIL, conflict_date.isoformat(), conflict_start)

    open_create_modal(driver)
    fill_create_form(driver, conflict_date, conflict_start)
    submit_modal(driver)

    alert = WebDriverWait(driver, WAIT_SECONDS).until(
        EC.visibility_of_element_located((By.XPATH, "//form//p[@role='alert']"))
    )
    message = normalize(alert.text).lower()
    assert "jadwal" in message, f"Pesan error tidak relevan: {message}"
    assert "bentrok" in message or "lain pada waktu" in message, \
        f"Pesan bentrok tidak sesuai: {message}"

    assert modal_is_open(driver, MODAL_CREATE_TITLE), "Form bentrok seharusnya tidak tersimpan."
    assert count_schedules(NADIA_EMAIL, conflict_date.isoformat(), conflict_start) == before

    wait_click(driver, "//button[@aria-label='Tutup']")


def tc_006_earliest_time(driver):
    open_merchant_schedule_page(driver)

    delete_schedules(NADIA_EMAIL, BOUND_LOW_DATE.isoformat())
    open_create_modal(driver)
    select_candidate(driver)
    select_availability(driver)

    values = time_option_values(driver)
    assert "09:00" in values, f"Opsi 09:00 tidak tersedia: {values}"

    set_date(driver, BOUND_LOW_DATE)
    set_time(driver, "09:00")
    set_location(driver, LOCATION)
    submit_modal(driver)
    wait_modal_closed(driver, MODAL_CREATE_TITLE)

    row = find_upcoming_row(driver, date_label(BOUND_LOW_DATE))
    text = normalize(row.text)
    assert time_label("09:00", "09:30") in text, f"Slot pagi tidak tersimpan: {text}"
    assert count_schedules(NADIA_EMAIL, BOUND_LOW_DATE.isoformat(), "09:00") == 1



def tc_007_latest_time(driver):
    open_merchant_schedule_page(driver)

    delete_schedules(NADIA_EMAIL, BOUND_HIGH_DATE.isoformat())
    open_create_modal(driver)
    select_candidate(driver)
    select_availability(driver)

    # Atur tanggal terlebih dahulu karena dropdown waktu
    # bisa dirender ulang setelah tanggal berubah.
    set_date(driver, BOUND_HIGH_DATE)

    # Ambil ulang elemen dropdown setelah perubahan tanggal.
    WebDriverWait(driver, WAIT_SECONDS).until(
        lambda d: len(Select(d.find_element(By.ID, "waktu")).options) > 1
    )

    select = Select(driver.find_element(By.ID, "waktu"))
    valid_options = [
        option for option in select.options
        if option.get_attribute("value")
    ]

    last_text = normalize(valid_options[-1].text)
    last_value = valid_options[-1].get_attribute("value")

    assert last_text.endswith("20.00"), (
        f"Slot terakhir bukan sesi malam 20.00: {last_text}"
    )

    # Ambil ulang dropdown sebelum memilih opsi.
    Select(driver.find_element(By.ID, "waktu")).select_by_value(last_value)

    set_location(driver, LOCATION)
    submit_modal(driver)
    wait_modal_closed(driver, MODAL_CREATE_TITLE)

    row = find_upcoming_row(driver, date_label(BOUND_HIGH_DATE))
    text = normalize(row.text)

    assert last_value in text, f"Slot terakhir tidak tersimpan: {text}"
    assert count_schedules(
        NADIA_EMAIL,
        BOUND_HIGH_DATE.isoformat(),
        last_value
    ) == 1


def tc_008_dropdown_boundaries(driver):
    open_merchant_schedule_page(driver)
    open_create_modal(driver)
    select_candidate(driver)

    values = time_option_values(driver)
    assert values, "Dropdown waktu kosong."
    assert min(values) >= "08:00", f"Ada opsi sebelum jam operasional: {min(values)}"
    assert max(values) <= "19:30", f"Ada opsi melewati jam operasional: {max(values)}"
    assert "20:30" not in values, "Opsi 20:30 seharusnya tidak ada."
    assert "21:00" not in values, "Opsi 21:00 seharusnya tidak ada."
    for value in values:
        hour, minute = value.split(":")
        assert minute in {"00", "30"}, f"Slot tidak kelipatan 30 menit: {value}"
        assert 8 <= int(hour) <= 19, f"Slot di luar jam kerja: {value}"

    # Slot terakhir harus berakhir tepat pukul 20.00.
    last_label = normalize(Select(driver.find_element(By.ID, "waktu")).options[-1].text)
    assert last_label.endswith("20.00"), f"Batas akhir jam kerja tidak sesuai: {last_label}"


# ---------------------------------------------------------------------------
# Test case: Portal Mahasiswa
# ---------------------------------------------------------------------------


def open_student_applications(driver, email: str):
    login(driver, email, STUDENT_PASSWORD, "/kesiapan-karier")
    wait_click(driver, "//aside//a[normalize-space()='Lamaran saya']")
    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located((By.XPATH, "//h1[normalize-space()='Lamaran Saya']"))
    )


def tc_009_student_schedule_card(driver):
    # Pastikan ada jadwal aktif milik Nadia.
    if latest_upcoming_schedule(NADIA_EMAIL) is None:
        raise AssertionError("Tidak ada jadwal aktif untuk Nadia Aulia. Jalankan test merchant lebih dulu.")

    open_student_applications(driver, NADIA_EMAIL)

    card = WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located(
            (By.XPATH, "//div[contains(@class,'rounded-lg')][.//h3[contains(., 'Pramusaji Akhir Pekan')]]")
        )
    )
    card.find_element(By.XPATH, ".//a[normalize-space()='Lihat Detail']").click()

    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located(
            (By.XPATH, "//h1[contains(normalize-space(), 'Detail Status dan Perkembangan Seleksi')]")
        )
    )

    schedule = latest_upcoming_schedule(NADIA_EMAIL)
    expected_date = date.fromisoformat(
    str(schedule["scheduled_date"])[:10]
    ).strftime("%d %B %Y")
    expected_time = time_label(schedule["start_time"], schedule["end_time"])
    expected_location = schedule["location"]

    text = body_text(driver)

    print("\n========== DEBUG STUDENT SCHEDULE ==========")
    print("URL:", driver.current_url)
    print("ISI HALAMAN:")
    print(text)
    print("============================================")

    assert "Jadwal Wawancara" in text or "JADWAL WAWANCARA" in text, "Kartu jadwal wawancara tidak tampil."
    assert f"Tanggal: {expected_date}" in text, f"Tanggal jadwal tidak sesuai: {expected_date}"
    expected_time_ui = expected_time.replace(":", ".")
    assert f"Waktu: {expected_time_ui}" in text, (
    f"Waktu jadwal tidak sesuai: {expected_time_ui}"
    )
    assert "Alamat / Tautan:" in text, "Baris alamat/tautan tidak ditemukan."
    assert expected_location in text, f"Link/alamat dari merchant tidak tampil: {expected_location}"


def tc_010_student_readonly_report(driver):
    report_app = application_with_final_report()
    if report_app is None:
        raise AssertionError("Tidak ada dokumen masukan final untuk diuji.")

    login(driver, report_app["email"], STUDENT_PASSWORD, "/kesiapan-karier")
    driver.get(f"{BASE_URL}/lamaran/{report_app['id']}/dokumen-masukan")

    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located(
            (By.XPATH, "//h1[contains(normalize-space(), 'Dokumen Masukan')]")
        )
    )

    text = body_text(driver)
    assert "Hanya baca." in text, "Keterangan read-only tidak tampil."
    assert "Ringkasan Penilaian Final" in text, "Ringkasan penilaian tidak tampil."
    assert "SKOR FINAL" in text, "Kontainer nilai tidak tampil."

    main = driver.find_element(By.TAG_NAME, "main")
    assert main.find_elements(By.CSS_SELECTOR, "input, textarea, select, form") == [], \
        "Halaman read-only tidak boleh memiliki elemen input/form."

    forbidden = ("simpan", "unggah", "upload", "ubah", "hapus")
    for button in main.find_elements(By.TAG_NAME, "button"):
        label = normalize(button.text).lower()
        assert not any(word in label for word in forbidden), \
            f"Tombol aksi tidak boleh ada pada halaman read-only: {label}"


# ---------------------------------------------------------------------------
# Parametrization
# ---------------------------------------------------------------------------
CASES = [
    ("TC.TUB7.001.001", tc_001_create_schedule),
    ("TC.TUB7.001.002", tc_002_empty_form_validation),
    ("TC.TUB7.001.003", tc_003_reschedule),
    ("TC.TUB7.001.004", tc_004_cancel_form),
    ("TC.TUB7.001.005", tc_005_conflict_schedule),
    ("TC.TUB7.001.006", tc_006_earliest_time),
    ("TC.TUB7.001.007", tc_007_latest_time),
    ("TC.TUB7.001.008", tc_008_dropdown_boundaries),
    ("TC.TUB7.002.001", tc_009_student_schedule_card),
    ("TC.TUB7.002.002", tc_010_student_readonly_report),
]


@pytest.mark.parametrize("case_id, scenario", CASES, ids=[case[0] for case in CASES])
def test_tub7_jadwal(driver, case_id, scenario):
    """Satu test case = satu skenario Selenium (lihat daftar di atas)."""
    print(f"\n[{case_id}] {scenario.__name__} | tanggal uji: {TARGET_DATE.isoformat()}")
    scenario(driver)


if __name__ == "__main__":
    sys.exit(pytest.main([__file__, "-v"]))