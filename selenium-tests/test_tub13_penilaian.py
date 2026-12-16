"""
Selenium E2E Test Suite - Fitur Input Evaluasi Khusus / Feedback Report (PBI-13)
================================================================================

Mencakup 10 test case:

  TC.TUB13.001.001  Positive / EP Valid             - Kirim evaluasi lengkap (skor 3)
  TC.TUB13.001.002  Negative / EP Invalid           - Kirim form kosong
  TC.TUB13.001.003  Negative / EP Invalid           - Catatan evaluasi CV dikosongkan
  TC.TUB13.001.004  Negative / EP Invalid           - Rekomendasi perbaikan dikosongkan
  TC.TUB13.001.005  Positive / BVA Batas Bawah      - Skor terendah (1) diterima
  TC.TUB13.001.006  Positive / BVA Batas Atas       - Skor tertinggi (5) diterima
  TC.TUB13.001.007  Positive / UI Verification      - Tidak ada opsi skor 0 / 6
  TC.TUB13.002.001  Positive / Transisi Navigasi    - Tombol Batal pada form evaluasi
  TC.TUB13.003.001  Positive / Student Portal       - Mahasiswa melihat feedback report
  TC.TUB13.003.002  Positive / Security Constraint  - Dokumen masukan read-only

Cara menjalankan (pop-up Microsoft Edge terbuka otomatis):
    pytest test_tub13_penilaian.py -v

Prasyarat:
    - Backend  : php artisan serve   (http://127.0.0.1:8000)
    - Frontend : npm run dev         (http://localhost:5173)
    - pip install selenium pytest

Catatan adaptasi terhadap kondisi aplikasi saat ini:
    - Route form evaluasi di aplikasi adalah
      /merchant/applications/:applicationId/feedback
      (dokumen uji menulis /merchant/evaluasi/raka).
    - Tombol submit berlabel "Kirim Feedback" dan Batal mengarah ke
      Detail Pelamar (bukan langsung ke daftar riwayat pelamar).
    - Validasi form dilakukan oleh JavaScript aplikasi (tombol submit
      bertipe "button", bukan native browser `required`), sehingga pesan
      error muncul sebagai alert di atas form + border merah pada field.
      Test memverifikasi perilaku validasi tersebut.
    - Kategori evaluasi (Dokumen CV, Portofolio, Keterampilan) dibaca
      dinamis dari API, sehingga test tidak bergantung pada ID kategori.
"""

from __future__ import annotations

import json
import os
import shutil
import sqlite3
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.edge.options import Options as EdgeOptions
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

# ---------------------------------------------------------------------------
# Konfigurasi
# ---------------------------------------------------------------------------


def _resolve_api_dir() -> Path:
    """Cari folder paruhkita-api dari lokasi file maupun current working dir."""
    here = Path(__file__).resolve().parent
    for anchor in (here, Path.cwd().resolve()):
        for folder in (anchor, *anchor.parents):
            candidate = folder / "paruhkita-api"
            if (candidate / "database" / "database.sqlite").exists():
                return candidate
            if (folder / "database" / "database.sqlite").exists() and (folder / "artisan").exists():
                return folder
    return here.parent / "paruhkita-api"


ROOT_DIR = Path(__file__).resolve().parent
API_DIR = _resolve_api_dir()
DB_PATH = API_DIR / "database" / "database.sqlite"

BASE_URL = os.getenv("PK_BASE_URL", "http://localhost:5173").rstrip("/")
WAIT_SECONDS = int(os.getenv("PK_WAIT", "20"))

MERCHANT_EMAIL = "merchant@paruhkita.test"
MERCHANT_PASSWORD = "password123"

RAKA_EMAIL = "raka@paruhkita.test"
RAKA_NAME = "Raka Pratama"
RAKA_PASSWORD = "password123"
RAKA_JOB_TITLE = "Barista Paruh Waktu"

CATEGORY_NOTES = {
    "cv": "CV rapi.",
    "portofolio": "Porto cukup.",
    "keterampilan": "keterampilan dasar oke.",
}
DEFAULT_RECOMMENDATION = "Tingkatkan proyek riil."

EN_DASH = "\u2013"

# ---------------------------------------------------------------------------
# Util
# ---------------------------------------------------------------------------


def normalize(text: str) -> str:
    return " ".join((text or "").split())


def body_text(driver) -> str:
    return normalize(driver.find_element(By.TAG_NAME, "body").text)


def note_for_category(name: str) -> str:
    lowered = name.lower()
    if "cv" in lowered:
        return CATEGORY_NOTES["cv"]
    if "portofolio" in lowered or "portfolio" in lowered:
        return CATEGORY_NOTES["portofolio"]
    if "keterampilan" in lowered or "skill" in lowered:
        return CATEGORY_NOTES["keterampilan"]
    return f"Catatan evaluasi {name}."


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


def raka_application_id() -> int:
    rows = db_query(
        """
        SELECT a.id
        FROM job_applications a
        JOIN users u ON u.id = a.user_id
        WHERE u.email = ?
        ORDER BY a.id
        LIMIT 1
        """,
        (RAKA_EMAIL,),
    )
    assert rows, "Lamaran milik Raka Pratama tidak ditemukan. Jalankan CandidateFlowSeeder."
    return rows[0]["id"]


def feedback_report(application_id: int):
    rows = db_query(
        "SELECT * FROM application_feedback_reports WHERE job_application_id = ?",
        (application_id,),
    )
    return rows[0] if rows else None


def feedback_categories(application_id: int):
    return db_query(
        """
        SELECT id, name, score, note, position, is_default
        FROM application_feedback_categories
        WHERE job_application_id = ?
        ORDER BY position, id
        """,
        (application_id,),
    )


def report_recommendations(report) -> list:
    if not report:
        return []
    raw = report.get("recommendations") or "[]"
    try:
        value = json.loads(raw)
    except (TypeError, json.JSONDecodeError):
        return []
    return value if isinstance(value, list) else []


def reset_feedback(application_id: int):
    """Kosongkan draf evaluasi agar skenario 'form kosong' bisa diuji."""
    db_execute(
        "UPDATE application_feedback_categories SET score = NULL, note = NULL WHERE job_application_id = ?",
        (application_id,),
    )
    db_execute(
        "UPDATE application_feedback_reports SET recommendations = '[]', status = 'draft' WHERE job_application_id = ?",
        (application_id,),
    )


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
            f"Gagal menjalankan 'php artisan {' '.join(args)}':\n{result.stdout}\n{result.stderr}"
        )
    return result.stdout.strip()


@pytest.fixture(scope="session", autouse=True)
def prepare_environment():
    """Pastikan aplikasi berjalan dan fixture Raka Pratama tersedia."""
    if not DB_PATH.exists():
        pytest.exit(f"Database tidak ditemukan: {DB_PATH}", returncode=1)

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

    if not db_query("SELECT 1 FROM users WHERE email = ?", (MERCHANT_EMAIL,)):
        _run_artisan(["db:seed", "--force"])

    has_raka = db_query(
        "SELECT 1 FROM users WHERE email = ? AND role = 'mahasiswa'",
        (RAKA_EMAIL,),
    )
    if not has_raka:
        _run_artisan(["db:seed", "--class=CandidateFlowSeeder", "--force"])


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


def open_feedback_page(driver):
    application_id = raka_application_id()
    login(driver, MERCHANT_EMAIL, MERCHANT_PASSWORD, "/merchant/dashboard")
    driver.get(f"{BASE_URL}/merchant/applications/{application_id}/feedback")

    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located(
            (By.XPATH, "//h1[contains(normalize-space(), 'Input Evaluasi Khusus Pelamar')]")
        )
    )
    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located((By.CSS_SELECTOR, "select[id^='score-']"))
    )
    # Beri waktu React menyelesaikan render awal sebelum interaksi pertama.
    time.sleep(0.6)
    return application_id


def category_sections(driver):
    return driver.find_elements(By.XPATH, "//section[.//select[starts-with(@id,'score-')]]")


def set_textarea(driver, element, value: str):
    driver.execute_script(
        """
        const el = arguments[0];
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLTextAreaElement.prototype, 'value'
        ).set;
        setter.call(el, arguments[1]);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        """,
        element,
        value,
    )


def category_names(driver):
    return [normalize(section.find_element(By.TAG_NAME, "h2").text) for section in category_sections(driver)]


def _expected_note(name: str, skip_note_keyword: str | None) -> str:
    if skip_note_keyword and skip_note_keyword.lower() in name.lower():
        return ""
    return note_for_category(name)


def _fill_once(driver, names, score: int, skip_note_keyword: str | None):
    for index, name in enumerate(names):
        section = category_sections(driver)[index]
        select_element = section.find_element(By.CSS_SELECTOR, "select[id^='score-']")
        if select_element.get_attribute("value") != str(score):
            Select(select_element).select_by_value(str(score))

        note = _expected_note(name, skip_note_keyword)
        section = category_sections(driver)[index]
        textarea = section.find_element(By.CSS_SELECTOR, "textarea[id^='note-']")
        if textarea.get_attribute("value") != note:
            set_textarea(driver, textarea, note)


def _form_matches(driver, names, score: int, skip_note_keyword: str | None, recommendation: str) -> bool:
    sections = category_sections(driver)
    if len(sections) != len(names):
        return False
    for index, name in enumerate(names):
        section = sections[index]
        if section.find_element(By.CSS_SELECTOR, "select[id^='score-']").get_attribute("value") != str(score):
            return False
        textarea = section.find_element(By.CSS_SELECTOR, "textarea[id^='note-']")
        if textarea.get_attribute("value") != _expected_note(name, skip_note_keyword):
            return False

    textarea = recommendation_textarea(driver)
    return textarea.get_attribute("value") == recommendation


def fill_form(driver, score: int, recommendation: str, skip_note_keyword: str | None = None):
    """Isi seluruh kategori + rekomendasi dengan verifikasi & retry.

    Interaksi pertama setelah halaman dimuat kadang tidak terdaftar oleh React,
    sehingga nilai field bisa kembali kosong saat re-render. Loop ini memastikan
    semua field benar-benar terisi sebelum form dikirim.
    """
    names = category_names(driver)
    assert names, "Kategori evaluasi tidak ditemukan pada form."

    for _ in range(5):
        _fill_once(driver, names, score, skip_note_keyword)

        textarea = recommendation_textarea(driver)
        if textarea.get_attribute("value") != recommendation:
            set_textarea(driver, textarea, recommendation)

        time.sleep(0.35)  # beri kesempatan React menyelesaikan re-render
        if _form_matches(driver, names, score, skip_note_keyword, recommendation):
            return [
                {"name": name, "note": _expected_note(name, skip_note_keyword)}
                for name in names
            ]

    raise AssertionError("Form evaluasi tidak stabil setelah beberapa kali percobaan pengisian.")


def recommendation_textarea(driver):
    return driver.find_element(
        By.XPATH,
        "//section[.//h2[contains(., 'Rekomendasi Perbaikan')]]//textarea",
    )


def click_submit(driver):
    wait_click(driver, "//button[normalize-space()='Kirim Feedback']")


def wait_success_page(driver):
    WebDriverWait(driver, WAIT_SECONDS).until(EC.url_contains("/feedback/success"))
    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located(
            (By.XPATH, "//h1[contains(normalize-space(), 'Feedback Berhasil Dikirim')]")
        )
    )
    assert "berhasil" in body_text(driver).lower(), "Notifikasi sukses tidak tampil."


def wait_validation_error(driver):
    alert = WebDriverWait(driver, WAIT_SECONDS).until(
        EC.visibility_of_element_located((By.XPATH, "//p[@role='alert']"))
    )
    text = normalize(alert.text)
    assert "lengkapi semua kolom" in text.lower(), f"Pesan validasi tidak sesuai: {text}"
    return text


# ---------------------------------------------------------------------------
# Test case: Merchant - Input Evaluasi
# ---------------------------------------------------------------------------


def tc_001_submit_valid_evaluation(driver):
    application_id = open_feedback_page(driver)

    filled = fill_form(driver, 3, DEFAULT_RECOMMENDATION)
    click_submit(driver)
    wait_success_page(driver)

    categories = feedback_categories(application_id)
    assert {category["score"] for category in categories} == {3}, f"Skor tidak tersimpan: {categories}"
    stored_notes = {category["name"]: category["note"] for category in categories}
    for item in filled:
        assert stored_notes.get(item["name"]) == item["note"], f"Catatan {item['name']} tidak tersimpan."

    report = feedback_report(application_id)
    assert report["status"] == "final", "Status laporan harus final setelah dikirim."
    assert DEFAULT_RECOMMENDATION in report_recommendations(report), "Rekomendasi tidak tersimpan."


def tc_002_empty_form(driver):
    application_id = raka_application_id()
    reset_feedback(application_id)

    open_feedback_page(driver)

    # Seluruh input dan dropdown harus kosong.
    for section in category_sections(driver):
        select = Select(section.find_element(By.CSS_SELECTOR, "select[id^='score-']"))
        assert select.first_selected_option.get_attribute("value") == "", "Dropdown skor tidak kosong."
        textarea = section.find_element(By.CSS_SELECTOR, "textarea[id^='note-']")
        assert textarea.get_attribute("value") == "", "Catatan evaluasi tidak kosong."
    assert recommendation_textarea(driver).get_attribute("value") == "", "Rekomendasi tidak kosong."

    click_submit(driver)

    wait_validation_error(driver)
    assert "/feedback/success" not in driver.current_url, "Form kosong seharusnya tidak terkirim."
    assert "Feedback Berhasil Dikirim" not in body_text(driver), "Notifikasi sukses tidak boleh muncul."

    report = feedback_report(application_id)
    assert report["status"] == "draft", "Data seharusnya belum dikirim (masih draft)."


def tc_003_missing_cv_note(driver):
    application_id = open_feedback_page(driver)
    before_notes = {category["name"]: category["note"] for category in feedback_categories(application_id)}

    fill_form(driver, 3, DEFAULT_RECOMMENDATION, skip_note_keyword="CV")
    click_submit(driver)

    wait_validation_error(driver)
    assert "/feedback/success" not in driver.current_url, "Form seharusnya ditolak."

    cv_section = None
    for section in category_sections(driver):
        name = section.find_element(By.TAG_NAME, "h2").text
        if "cv" in name.lower():
            cv_section = section
            break
    assert cv_section is not None, "Section Dokumen CV tidak ditemukan."

    cv_textarea = cv_section.find_element(By.CSS_SELECTOR, "textarea[id^='note-']")
    assert "border-rose-400" in (cv_textarea.get_attribute("class") or ""), \
        "Field Catatan Evaluasi CV tidak ditandai error."
    assert "wajib diisi" in normalize(cv_section.text).lower(), \
        "Keterangan wajib diisi tidak tampil pada field Catatan Evaluasi CV."

    # Data tidak boleh berubah karena validasi gagal.
    after_notes = {category["name"]: category["note"] for category in feedback_categories(application_id)}
    assert after_notes == before_notes, "Data evaluasi seharusnya tidak tersimpan saat validasi gagal."


def tc_004_missing_recommendation(driver):
    open_feedback_page(driver)

    fill_form(driver, 3, "")
    click_submit(driver)

    wait_validation_error(driver)
    assert "/feedback/success" not in driver.current_url, "Form seharusnya ditolak."

    textarea = recommendation_textarea(driver)
    assert "border-rose-400" in (textarea.get_attribute("class") or ""), \
        "Textarea Rekomendasi Perbaikan tidak ditandai error."
    assert "wajib diisi" in body_text(driver).lower(), "Keterangan wajib diisi tidak tampil."


def tc_005_lowest_score(driver):
    application_id = open_feedback_page(driver)

    fill_form(driver, 1, "Latihan dasar perlu ditingkatkan sebelum melamar kembali.")
    click_submit(driver)
    wait_success_page(driver)

    categories = feedback_categories(application_id)
    assert {category["score"] for category in categories} == {1}, f"Skor batas bawah gagal: {categories}"
    assert all((category["note"] or "").strip() for category in categories), "Catatan wajib terisi."


def tc_006_highest_score(driver):
    application_id = open_feedback_page(driver)

    fill_form(driver, 5, "Pertahankan performa terbaik dan perluas portofolio.")
    click_submit(driver)
    wait_success_page(driver)

    categories = feedback_categories(application_id)
    assert {category["score"] for category in categories} == {5}, f"Skor batas atas gagal: {categories}"
    assert all((category["note"] or "").strip() for category in categories), "Catatan wajib terisi."


def tc_007_score_dropdown_range(driver):
    open_feedback_page(driver)

    sections = category_sections(driver)
    assert sections, "Kategori evaluasi tidak ditemukan."

    expected = {"1", "2", "3", "4", "5"}
    for section in sections:
        select = Select(section.find_element(By.CSS_SELECTOR, "select[id^='score-']"))
        values = {option.get_attribute("value") for option in select.options if option.get_attribute("value")}
        name = normalize(section.find_element(By.TAG_NAME, "h2").text)

        assert "0" not in values, f"Kategori '{name}' memiliki opsi skor 0."
        assert "6" not in values, f"Kategori '{name}' memiliki opsi skor 6."
        assert values == expected, f"Opsi skor kategori '{name}' tidak sesuai: {sorted(values)}"


def tc_008_cancel_navigation(driver):
    application_id = open_feedback_page(driver)

    before = report_recommendations(feedback_report(application_id))

    fill_form(driver, 4, "Isian form acak yang tidak disimpan.")

    wait_click(driver, "//button[normalize-space()='Batal']")

    WebDriverWait(driver, WAIT_SECONDS).until(
        lambda d: d.current_url.rstrip("/").endswith(f"/merchant/applications/{application_id}")
    )
    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located((By.XPATH, "//*[contains(normalize-space(), 'Kembali ke Daftar Pelamar')]"))
    )

    after = report_recommendations(feedback_report(application_id))
    assert after == before, "Data seharusnya tidak tersimpan setelah tombol Batal."


# ---------------------------------------------------------------------------
# Test case: Portal Mahasiswa
# ---------------------------------------------------------------------------


def open_student_application(driver):
    login(driver, RAKA_EMAIL, RAKA_PASSWORD, "/kesiapan-karier")
    wait_click(driver, "//aside//a[normalize-space()='Lamaran saya']")
    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located((By.XPATH, "//h1[normalize-space()='Lamaran Saya']"))
    )

    card = WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located(
            (By.XPATH, f"//div[contains(@class,'rounded-lg')][.//h3[contains(., '{RAKA_JOB_TITLE}')]]")
        )
    )
    card.find_element(By.XPATH, ".//a[normalize-space()='Lihat Detail']").click()

    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located(
            (By.XPATH, "//h1[contains(normalize-space(), 'Detail Status dan Perkembangan Seleksi')]")
        )
    )


def tc_009_student_sees_feedback(driver):
    application_id = raka_application_id()
    report = feedback_report(application_id)
    assert report is not None, "Feedback report untuk Raka tidak ditemukan."
    assert report["status"] == "final", "Feedback report harus berstatus final."

    open_student_application(driver)

    wait_click(driver, "//a[normalize-space()='Rekomendasi Perbaikan']")
    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located(
            (By.XPATH, "//h1[contains(normalize-space(), 'Detail Lamaran Anda')]")
        )
    )

    # Ringkasan skor wajib tampil.
    text = body_text(driver)
    assert "Ringkasan" in text or "Dokumen Masukan" in text, "Ringkasan skor tidak tampil."
    for key, label in (("cv_score", "Dokumen CV"), ("portfolio_score", "Portofolio"), ("skills_score", "Keterampilan")):
        assert report.get(key) is not None, f"Skor {key} kosong."
        assert label in text, f"Label skor '{label}' tidak tampil."
        assert f"{report[key]}" in text, f"Nilai skor {label} tidak tampil."

    wait_click(driver, "//a[contains(., 'Lihat Dokumen Masukan')]")
    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located(
            (By.XPATH, "//h1[contains(normalize-space(), 'Dokumen Masukan')]")
        )
    )

    document_text = body_text(driver)
    lowered = document_text.lower()
    assert RAKA_NAME in document_text, "Nama kandidat tidak tampil pada dokumen masukan."
    assert "ringkasan penilaian final" in lowered, "Ringkasan penilaian tidak tampil."
    assert "rekomendasi perbaikan tertulis" in lowered, "Rekomendasi perbaikan tidak tampil."

    for recommendation in report_recommendations(report):
        assert recommendation in document_text, f"Teks justifikasi tidak tampil: {recommendation}"

    for category in feedback_categories(application_id):
        if (category["note"] or "").strip():
            assert category["note"] in document_text, f"Catatan '{category['name']}' tidak tampil."
            assert f"{category['score']}" in document_text, f"Skor '{category['name']}' tidak tampil."


def tc_010_student_readonly(driver):
    application_id = raka_application_id()

    login(driver, RAKA_EMAIL, RAKA_PASSWORD, "/kesiapan-karier")
    driver.get(f"{BASE_URL}/lamaran/{application_id}/dokumen-masukan")

    WebDriverWait(driver, WAIT_SECONDS).until(
        EC.presence_of_element_located(
            (By.XPATH, "//h1[contains(normalize-space(), 'Dokumen Masukan')]")
        )
    )

    text = body_text(driver).lower()
    assert "hanya baca." in text, "Keterangan read-only tidak tampil."
    assert "final - hanya baca" in text, "Status dokumen final tidak tampil."
    assert "ringkasan penilaian final" in text, "Ringkasan penilaian tidak tampil."

    main = driver.find_element(By.TAG_NAME, "main")
    assert main.find_elements(By.CSS_SELECTOR, "input, textarea, select, form") == [], \
        "Halaman read-only tidak boleh memiliki elemen input/form."

    forbidden = ("simpan", "unggah", "upload", "ubah", "hapus", "edit")
    for button in main.find_elements(By.TAG_NAME, "button"):
        label = normalize(button.text).lower()
        assert not any(word in label for word in forbidden), \
            f"Tombol aksi tidak boleh ada pada halaman read-only: {label}"


# ---------------------------------------------------------------------------
# Parametrization
# ---------------------------------------------------------------------------
CASES = [
    ("TC.TUB13.001.001", tc_001_submit_valid_evaluation),
    ("TC.TUB13.001.002", tc_002_empty_form),
    ("TC.TUB13.001.003", tc_003_missing_cv_note),
    ("TC.TUB13.001.004", tc_004_missing_recommendation),
    ("TC.TUB13.001.005", tc_005_lowest_score),
    ("TC.TUB13.001.006", tc_006_highest_score),
    ("TC.TUB13.001.007", tc_007_score_dropdown_range),
    ("TC.TUB13.002.001", tc_008_cancel_navigation),
    ("TC.TUB13.003.001", tc_009_student_sees_feedback),
    ("TC.TUB13.003.002", tc_010_student_readonly),
]


@pytest.mark.parametrize("case_id, scenario", CASES, ids=[case[0] for case in CASES])
def test_tub13_penilaian(driver, case_id, scenario):
    """Satu test case = satu skenario Selenium (lihat daftar di atas)."""
    print(f"\n[{case_id}] {scenario.__name__}")
    scenario(driver)


if __name__ == "__main__":
    sys.exit(pytest.main([__file__, "-v"]))
