#!/usr/bin/env python
"""
Selenium E2E Test - Fitur Menjadwalkan Wawancara (Merchant ParuhKita)
====================================================================

Test case:
  TC.TUB7.001.001 (Positive / EP Valid)
      Merchant login -> menu Jadwal -> "Buat Jadwal Baru" -> isi form -> Simpan
      Expected: pop-up tertutup & jadwal baru muncul di "Jadwal Mendatang"
                dengan tombol "Mulai Penilaian".

  TC.TUB7.001.002 (Negative / EP Invalid)
      Buka pop-up "Buat Jadwal Baru" -> semua input kosong -> langsung Simpan
      Expected: form ditolak, muncul pesan validasi "wajib diisi",
                data tidak tersimpan.

Catatan adaptasi dari dokumen uji:
  - Tanggal data uji "14 Okt 2026" sudah lewat (hari ini 14 Nov 2026), sehingga
    dipakai Rabu, 25 Nov 2026 (masih hari Rabu sesuai ketersediaan kandidat).
  - Tidak ada field "Agenda" di UI. Jenis agenda diturunkan otomatis dari lokasi:
    link http(s) => Wawancara Online, selain itu => Wawancara Tatap Muka.
    Karena data uji memakai "google.com" (tanpa http://), hasilnya Tatap Muka.
  - Tombol simpan di UI bernama "Buat jadwal" (bukan "Simpan").

Pemakaian:
    python test_jadwal_wawancara.py
Prasyarat:
    - Backend  : php artisan serve      (http://127.0.0.1:8000)
    - Frontend : npm run dev            (http://localhost:5173)
    - pip install selenium
"""

import os
import sqlite3
import sys
import time
import traceback
from datetime import datetime
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # pragma: no cover - platform lama
    pass

from selenium import webdriver
from selenium.common.exceptions import (
    NoSuchElementException,
    StaleElementReferenceException,
    TimeoutException,
)
from selenium.webdriver.common.by import By
from selenium.webdriver.edge.options import Options as EdgeOptions
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

# ---------------------------------------------------------------------------
# Konfigurasi
# ---------------------------------------------------------------------------
ROOT_DIR = Path(__file__).resolve().parent
BASE_URL = os.getenv("PK_BASE_URL", "http://localhost:5173")
ARTIFACT_DIR = ROOT_DIR / "selenium-artifacts"
ARTIFACT_DIR.mkdir(exist_ok=True)


def resolve_db_path():
    """Cari database.sqlite Laravel, siapa tahu script dipindah/di-copy.

    Urutan pencarian:
      1. Env var PK_DB_PATH (kalau di-set, dipakai langsung)
      2. <folder script>/paruhkita-api/database/database.sqlite
      3. <folder induk script>/paruhkita-api/database/database.sqlite
      4. <cwd>/paruhkita-api/database/database.sqlite
      5. <induk cwd>/paruhkita-api/database/database.sqlite
    """
    override = os.getenv("PK_DB_PATH")
    candidates = []
    if override:
        candidates.append(Path(override).expanduser())

    for root in (ROOT_DIR, ROOT_DIR.parent, Path.cwd(), Path.cwd().parent):
        candidates.append(root / "paruhkita-api" / "database" / "database.sqlite")

    for candidate in candidates:
        try:
            if candidate.is_file():
                return candidate.resolve()
        except OSError:
            continue

    # Tidak ketemu: kembalikan tebakan terdekat supaya pesan errornya informatif
    return (ROOT_DIR / "paruhkita-api" / "database" / "database.sqlite").resolve()


DB_PATH = resolve_db_path()

MERCHANT_EMAIL = "merchant@paruhkita.test"
MERCHANT_PASSWORD = "password123"

CANDIDATE_NAME = "Nadia Aulia"
TARGET_DATE = "2026-11-25"          # Rabu
TARGET_DATE_LABEL = "Rabu, 25 Nov 2026"
TARGET_TIME = "16:00"
TARGET_TIME_LABEL = "16:00 – 16:30 WIB"
LOCATION = "google.com"
AVAILABILITY_KEYWORD = "Rabu"        # ketersediaan Nadia: Rabu, 09.00 – 17.00

WAIT = 20

# ---------------------------------------------------------------------------
# Util
# ---------------------------------------------------------------------------
results = []


def log(message):
    print(message, flush=True)


def record(case_id, step, passed, detail=""):
    results.append({"case": case_id, "step": step, "passed": passed, "detail": detail})
    status = "PASS" if passed else "FAIL"
    log(f"   [{status}] {step}" + (f" -> {detail}" if detail else ""))


def screenshot(driver, name):
    if driver is None:
        return
    stamp = datetime.now().strftime("%H%M%S")
    path = ARTIFACT_DIR / f"{stamp}_{name}.png"
    try:
        driver.save_screenshot(str(path))
        log(f"   (screenshot: {path.name})")
    except Exception as exc:  # pragma: no cover - artefak opsional
        log(f"   (screenshot gagal: {exc})")


def wait_click(wait, xpath):
    element = wait.until(EC.element_to_be_clickable((By.XPATH, xpath)))
    element.click()
    return element


def set_react_input_value(driver, element, value):
    """Set nilai input React terkontrol + picu event input/change."""
    driver.execute_script(
        """
        const el = arguments[0];
        const value = arguments[1];
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype, 'value'
        ).set;
        setter.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        """,
        element,
        value,
    )


def select_option_containing(select_element, keyword):
    select = Select(select_element)
    for option in select.options:
        if keyword.lower() in option.text.lower():
            select.select_by_visible_text(option.text)
            return option.text
    raise AssertionError(f"Opsi dengan kata kunci '{keyword}' tidak ditemukan")


# ---------------------------------------------------------------------------
# Database helper (untuk memastikan data benar-benar tersimpan / tidak tersimpan)
# ---------------------------------------------------------------------------
def schedule_count(date_str, candidate_email="nadia@paruhkita.test"):
    try:
        with sqlite3.connect(f"file:{DB_PATH.as_posix()}?mode=ro", uri=True) as con:
            row = con.execute(
                """
                SELECT COUNT(*)
                FROM interview_schedules s
                JOIN job_applications a ON a.id = s.job_application_id
                JOIN users u ON u.id = a.user_id
                WHERE date(s.scheduled_date) = ? AND u.email = ?
                """,
                (date_str, candidate_email),
            ).fetchone()
            return row[0]
    except sqlite3.Error as exc:
        log(f"   (peringatan: gagal baca DB: {exc})")
        return -1


def reset_test_data(date_str):
    """Hapus jadwal uji sebelumnya agar skenario bisa dijalankan berulang."""
    try:
        with sqlite3.connect(DB_PATH) as con:
            deleted = con.execute(
                """
                DELETE FROM interview_schedules
                WHERE date(scheduled_date) = ?
                  AND job_application_id IN (
                      SELECT a.id
                      FROM job_applications a
                      JOIN users u ON u.id = a.user_id
                      WHERE u.email = 'nadia@paruhkita.test'
                  )
                """,
                (date_str,),
            ).rowcount
            con.commit()
        return deleted
    except sqlite3.Error as exc:
        log(f"   (peringatan: gagal bersihkan data uji: {exc})")
        return 0


# ---------------------------------------------------------------------------
# Langkah UI
# ---------------------------------------------------------------------------
def login_merchant(driver, wait):
    log("\n[Persiapan] Login merchant & buka menu Jadwal")

    driver.get(f"{BASE_URL}/login")
    driver.execute_script("window.localStorage.clear(); window.sessionStorage.clear();")
    driver.get(f"{BASE_URL}/login")

    email = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[type='email']")))
    password = driver.find_element(By.CSS_SELECTOR, "input[type='password']")
    email.clear()
    email.send_keys(MERCHANT_EMAIL)
    password.clear()
    password.send_keys(MERCHANT_PASSWORD)
    driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()

    wait.until(EC.url_contains("/merchant/dashboard"))
    log(f"   Login berhasil -> {driver.current_url}")

    # Klik menu sidebar "Jadwal"
    try:
        wait_click(wait, "//aside//button[normalize-space()='Jadwal']")
    except (TimeoutException, NoSuchElementException):
        driver.get(f"{BASE_URL}/merchant/jadwal")

    wait.until(
        EC.presence_of_element_located(
            (By.XPATH, "//h1[contains(normalize-space(), 'Jadwal Seleksi')]")
        )
    )
    log(f"   Berada di halaman Jadwal -> {driver.current_url}")


def open_create_modal(driver, wait):
    wait_click(wait, "(//button[contains(., 'Buat Jadwal Baru')])[1]")
    if not wait.until(
        EC.visibility_of_element_located((By.XPATH, "//h2[normalize-space()='Tambah jadwal wawancara']"))
    ):
        raise AssertionError("Pop-up 'Buat Jadwal Baru' tidak muncul.")


def modal_is_open(driver):
    return bool(driver.find_elements(By.XPATH, "//h2[normalize-space()='Tambah jadwal wawancara']"))


def row_xpath(date_label):
    return (
        "//section[.//h2[normalize-space()='Jadwal Mendatang']]"
        "//div[contains(@class,'md:flex-row')]"
        f"[.//*[contains(normalize-space(), '{CANDIDATE_NAME}')]]"
        f"[contains(normalize-space(), '{date_label}')]"
    )


# ---------------------------------------------------------------------------
# TC.TUB7.001.001 - Positive
# ---------------------------------------------------------------------------
def tc_positive(driver, wait):
    case_id = "TC.TUB7.001.001"
    log(f"\n=== {case_id} | Positive / EP Valid ===")

    log("   Langkah 1: Klik 'Buat Jadwal Baru'")
    open_create_modal(driver, wait)
    record(case_id, "Langkah 1 - pop-up Buat Jadwal Baru terbuka", True)
    screenshot(driver, "TC001_01_modal_open")

    log("   Langkah 2: Isi Nama, Tanggal, Waktu, Link Google Meet, Jenis Agenda")

    # Nama kandidat (data kandidat dimuat async)
    candidate_select = wait.until(EC.presence_of_element_located((By.ID, "kandidat")))
    wait.until(
        lambda d: len(Select(d.find_element(By.ID, "kandidat")).options) > 1
        and any(CANDIDATE_NAME.lower() in o.text.lower() for o in Select(d.find_element(By.ID, "kandidat")).options)
    )
    picked_candidate = select_option_containing(candidate_select, CANDIDATE_NAME)
    record(case_id, "Langkah 2a - Nama kandidat dipilih", True, picked_candidate)

    # Ketersediaan jadwal (wajib di UI; memilih ini mengisi tanggal & waktu otomatis)
    availability = wait.until(EC.element_to_be_clickable((By.ID, "ketersediaan")))
    wait.until(lambda d: not d.find_element(By.ID, "ketersediaan").get_attribute("disabled"))
    picked_availability = select_option_containing(availability, AVAILABILITY_KEYWORD)
    record(case_id, "Langkah 2b - Ketersediaan jadwal dipilih", True, picked_availability)

    # Tanggal seleksi
    date_input = driver.find_element(By.ID, "tanggal")
    set_react_input_value(driver, date_input, TARGET_DATE)
    time.sleep(0.3)
    actual_date = driver.find_element(By.ID, "tanggal").get_attribute("value")
    record(case_id, "Langkah 2c - Tanggal seleksi diisi", actual_date == TARGET_DATE, actual_date)

    # Waktu seleksi
    time_select = Select(driver.find_element(By.ID, "waktu"))
    time_select.select_by_value(TARGET_TIME)
    time.sleep(0.2)
    record(case_id, "Langkah 2d - Waktu seleksi dipilih", True, TARGET_TIME)

    # Lokasi / link
    location = driver.find_element(By.ID, "lokasi")
    location.clear()
    location.send_keys(LOCATION)
    record(case_id, "Langkah 2e - Link/lokasi diisi", True, LOCATION)

    # Jenis agenda: tidak ada field khusus; diturunkan dari lokasi
    jenis_agenda = "Wawancara Tatap Muka" if not LOCATION.lower().startswith(("http://", "https://")) else "Wawancara Online"
    record(case_id, "Langkah 2f - Jenis agenda terdeteksi", True, jenis_agenda)

    screenshot(driver, "TC001_02_form_filled")

    log("   Langkah 3: Klik tombol 'Simpan' (label UI: 'Buat jadwal')")
    wait_click(wait, "//form//button[@type='submit']")

    try:
        wait.until(lambda d: not modal_is_open(d))
        record(case_id, "Langkah 3 - pop-up tertutup setelah simpan", True)
    except TimeoutException:
        error_text = ""
        try:
            error_text = driver.find_element(By.XPATH, "//form//p[@role='alert']").text
        except NoSuchElementException:
            pass
        record(case_id, "Langkah 3 - pop-up tertutup setelah simpan", False, error_text or "modal masih terbuka")
        screenshot(driver, "TC001_03_modal_still_open")
        return

    # Toast sukses (opsional, cepat hilang)
    try:
        toast = wait.until(
            EC.presence_of_element_located(
                (By.XPATH, "//div[@role='status'][contains(., 'berhasil dibuat')]")
            )
        )
        record(case_id, "Toast sukses tampil", True, toast.text.strip())
    except TimeoutException:
        record(case_id, "Toast sukses tampil", False, "toast tidak terlihat")

    # Verifikasi di daftar Jadwal Mendatang
    log("   Verifikasi: jadwal baru muncul di 'Jadwal Mendatang'")
    try:
        row = wait.until(EC.presence_of_element_located((By.XPATH, row_xpath(TARGET_DATE_LABEL))))
    except TimeoutException:
        record(
            case_id,
            "Jadwal baru tampil di daftar 'Jadwal Mendatang'",
            False,
            f"baris {CANDIDATE_NAME} / {TARGET_DATE_LABEL} tidak ditemukan",
        )
        screenshot(driver, "TC001_04_row_not_found")
        return

    row_text = " ".join(row.text.split())
    record(case_id, "Jadwal baru tampil di daftar 'Jadwal Mendatang'", True, row_text[:160])

    record(case_id, "Tanggal & jam sesuai data uji", TARGET_DATE_LABEL in row_text and TARGET_TIME_LABEL in row_text, row_text)
    record(case_id, "Lokasi/link tampil", LOCATION in row_text, row_text)
    record(case_id, "Jenis agenda 'Wawancara Tatap Muka' tampil", jenis_agenda in row_text, row_text)

    try:
        btn = row.find_element(By.XPATH, ".//button[normalize-space()='Mulai Penilaian']")
        record(case_id, "Tombol 'Mulai Penilaian' tersedia", btn.is_displayed())
    except NoSuchElementException:
        record(case_id, "Tombol 'Mulai Penilaian' tersedia", False, "tombol tidak ditemukan")

    saved = schedule_count(TARGET_DATE)
    record(case_id, "Data tersimpan di database (1 jadwal)", saved == 1, f"jumlah={saved}")

    screenshot(driver, "TC001_05_schedule_listed")


# ---------------------------------------------------------------------------
# TC.TUB7.001.002 - Negative
# ---------------------------------------------------------------------------
def tc_negative(driver, wait):
    case_id = "TC.TUB7.001.002"
    log(f"\n=== {case_id} | Negative / EP Invalid ===")

    before = schedule_count(TARGET_DATE)
    log(f"   Jumlah jadwal {CANDIDATE_NAME} pada {TARGET_DATE} sebelum uji: {before}")

    log("   Langkah 1: Kosongkan semua input (form baru masih kosong)")
    open_create_modal(driver, wait)
    screenshot(driver, "TC002_01_modal_empty")

    # Pastikan semua field benar-benar kosong
    field_values = {
        "kandidat": driver.find_element(By.ID, "kandidat").get_attribute("value"),
        "ketersediaan": driver.find_element(By.ID, "ketersediaan").get_attribute("value"),
        "tanggal": driver.find_element(By.ID, "tanggal").get_attribute("value"),
        "waktu": driver.find_element(By.ID, "waktu").get_attribute("value"),
        "lokasi": driver.find_element(By.ID, "lokasi").get_attribute("value"),
    }
    all_empty = all((v or "") == "" for v in field_values.values())
    record(case_id, "Langkah 1 - semua kolom kosong", all_empty, str(field_values))

    log("   Langkah 2: Langsung klik tombol 'Simpan' (label UI: 'Buat jadwal')")
    wait_click(wait, "//form//button[@type='submit']")
    time.sleep(0.8)

    expected_messages = [
        "Nama kandidat wajib dipilih.",
        "Ketersediaan jadwal wajib dipilih.",
        "Tanggal seleksi wajib diisi.",
        "Waktu seleksi wajib dipilih.",
        "Lokasi atau link pertemuan wajib diisi.",
    ]

    modal_text = ""
    if modal_is_open(driver):
        modal_text = " ".join(driver.find_element(By.TAG_NAME, "body").text.split())

    for message in expected_messages:
        record(case_id, f"Pesan validasi: \"{message}\"", message in modal_text)

    record(case_id, "Langkah 2 - form ditolak (pop-up tetap terbuka)", modal_is_open(driver))

    after = schedule_count(TARGET_DATE)
    record(case_id, "Data tidak tersimpan (jumlah jadwal tidak berubah)", after == before, f"sebelum={before}, sesudah={after}")

    screenshot(driver, "TC002_02_validation_errors")

    # Tutup modal agar browser bersih
    try:
        driver.find_element(By.XPATH, "//button[@aria-label='Tutup']").click()
    except NoSuchElementException:
        pass


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
def main():
    log("=" * 78)
    log(" SELENIUM E2E TEST - FITUR MENJADWALKAN WAWANCARA (MERCHANT)")
    log("=" * 78)
    log(f" Frontend : {BASE_URL}")
    log(f" Database : {DB_PATH}")

    if not DB_PATH.exists():
        log(f"ERROR: database.sqlite tidak ditemukan di:\n         {DB_PATH}")
        log("       Jalankan script dari folder repo ParuhKita, atau set env var:")
        log(r"       set PK_DB_PATH=D:\path\ke\paruhkita-api\database\database.sqlite")
        return 2

    deleted = reset_test_data(TARGET_DATE)
    log(f" Data uji lama dibersihkan: {deleted} baris")

    options = EdgeOptions()
    options.add_argument("--start-maximized")
    options.add_argument("--no-first-run")
    options.add_argument("--disable-features=msEdgeSidebarV2")
    options.add_experimental_option("excludeSwitches", ["enable-automation"])

    driver = None
    exit_code = 1
    try:
        driver = webdriver.Edge(options=options)
        wait = WebDriverWait(driver, WAIT)
        login_merchant(driver, wait)
        tc_positive(driver, wait)
        tc_negative(driver, wait)
    except Exception:
        log("\nERROR tak terduga saat menjalankan test:")
        traceback.print_exc()
        screenshot(driver, "ERROR")
    finally:
        if driver is not None:
            time.sleep(1.5)
            driver.quit()

    # ------------------------------------------------------------------
    # Ringkasan
    # ------------------------------------------------------------------
    log("\n" + "=" * 78)
    log(" RINGKASAN HASIL")
    log("=" * 78)

    case_ids = sorted({item["case"] for item in results})
    for case_id in case_ids:
        items = [item for item in results if item["case"] == case_id]
        passed = sum(1 for item in items if item["passed"])
        total = len(items)
        status = "PASS" if passed == total else "FAIL"
        log(f" {case_id} : {status} ({passed}/{total} check)")

    failed = [item for item in results if not item["passed"]]
    if failed:
        log("\n Check yang gagal:")
        for item in failed:
            log(f"   - [{item['case']}] {item['step']} -> {item['detail']}")
        exit_code = 1
    else:
        exit_code = 0

    log(f"\n Screenshot tersimpan di: {ARTIFACT_DIR}")
    return exit_code


if __name__ == "__main__":
    sys.exit(main())
