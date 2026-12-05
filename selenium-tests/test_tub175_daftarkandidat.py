"""
Selenium E2E Test Suite - TUB-175 Manajemen Pencarian & Daftar Kandidat
======================================================================

Mencakup 10 test case (8 Positive, 2 Negative) berdasarkan dokumen
"TUB-175 Manajemen Pencarian & Daftar Kandidat.xlsx":

  TC.TSR.001.001  Positive / Pencarian & filter keterampilan + ketersediaan
  TC.TSR.001.002  Negative / Pencarian kandidat tidak ditemukan
  TC.TSR.001.003  Positive / Melihat detail profil kandidat
  TC.TSR.002.001  Positive / Membuat daftar shortlist baru
  TC.TSR.002.002  Negative / Validasi nama shortlist kosong
  TC.TSR.002.003  Positive / Menambahkan kandidat + catatan ke shortlist
  TC.TSR.002.004  Positive / BVA catatan kandidat 1.000 karakter
  TC.TSR.002.005  Positive / Mengubah nama shortlist & catatan kandidat
  TC.TSR.002.006  Positive / Pembatalan pembuatan daftar shortlist
  TC.TSR.002.007  Positive / Menghapus kandidat dari daftar shortlist

Prasyarat:
  - Frontend berjalan di http://localhost:5173
  - Backend berjalan di http://127.0.0.1:8000
  - Database sudah di-seed (minimal DatabaseSeeder + CandidateFlowSeeder)
  - Akun merchant: merchant@paruhkita.test / password123

Cara menjalankan (dari folder paruhkita-fe, sama seperti screenshot):
    .venv\\Scripts\\Activate.ps1
    pytest ..\\selenium-tests\\test_tub175_daftarkandidat.py -v

Atau dari folder selenium-tests:
    ..\\paruhkita-fe\\.venv\\Scripts\\python.exe -m pytest test_tub175_daftarkandidat.py -v

Environment opsional:
    PARUHKITA_BASE_URL   (default: http://localhost:5173)
    PARUHKITA_API_URL    (default: http://127.0.0.1:8000/api)
    PARUHKITA_BROWSER    (edge|chrome, default: edge)
    PARUHKITA_HEADLESS   (1 untuk headless, default: headed)
"""

import json
import os
import time
import urllib.error
import urllib.request
from datetime import datetime

import pytest
from selenium import webdriver
from selenium.common.exceptions import TimeoutException, WebDriverException
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

BASE_URL = os.getenv("PARUHKITA_BASE_URL", "http://localhost:5173").rstrip("/")
API_BASE_URL = os.getenv("PARUHKITA_API_URL", "http://127.0.0.1:8000/api").rstrip("/")

MERCHANT_ACCOUNT = {"email": "merchant@paruhkita.test", "password": "password123"}

TALENT_SEARCH_PATH = "/merchant/talent-search"
SHORTLISTS_PATH = "/merchant/shortlists"

DEFAULT_TIMEOUT = 45
SHORT_WAIT = 10

AVAILABILITY_DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]

# Semua shortlist yang dibuat suite ini memakai prefix ini agar mudah dibersihkan.
TEST_SHORTLIST_PREFIX = "QA TUB175"

CURRENT_ROLE = None


# ---------------------------------------------------------------------------
# Driver & utilitas umum
# ---------------------------------------------------------------------------
def create_driver():
    """Buat WebDriver Edge (default) atau Chrome sesuai environment."""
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
            # Fallback ke Chrome bila Edge tidak tersedia di mesin penguji.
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
    """Buka route SPA lalu tunggu konten kuncinya muncul.

    Jika aplikasi sudah termuat, navigasi memakai history API (seperti
    test_log_aktivitas) agar tidak reload seluruh bundle. Reload penuh hanya
    dilakukan saat berada di route yang sama (butuh data segar) atau saat
    SPA navigation gagal.
    """
    same_path = current_path(driver) == path
    app_loaded = "/login" not in driver.current_url and bool(current_path(driver))

    if app_loaded and not same_path:
        try:
            spa_go(driver, path)
            WebDriverWait(driver, 15).until(lambda d: current_path(d) == path)
        except (TimeoutException, WebDriverException):
            driver.get(f"{BASE_URL}{path}")
    else:
        driver.get(f"{BASE_URL}{path}")

    WebDriverWait(driver, timeout).until(lambda d: current_path(d) == path)
    if expected_text:
        wait_body_contains(driver, expected_text, timeout)


def xpath_attr_text(value):
    """Bungkus teks ke literal XPath yang aman untuk nama tanpa kutip."""
    escaped = value.replace('"', '\\"')
    return f'"{escaped}"'


# ---------------------------------------------------------------------------
# Login merchant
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


# ---------------------------------------------------------------------------
# Utilitas halaman Cari Talenta
# ---------------------------------------------------------------------------
def open_talent_search(driver):
    open_path(driver, TALENT_SEARCH_PATH, expected_text="Cari Talenta")
    wait_talent_search_settled(driver)


def wait_talent_search_settled(driver, timeout=DEFAULT_TIMEOUT):
    """Tunggu skeleton loading hilang dan hasil/empty state tampil."""
    def condition(d):
        if d.find_elements(By.CSS_SELECTOR, "div.animate-pulse"):
            return False
        text = body_text(d).lower()
        return (
            len(d.find_elements(By.CSS_SELECTOR, "main article")) > 0
            or "tidak ada kandidat yang sesuai" in text
            or "kandidat tidak ditemukan" in text
        )

    WebDriverWait(driver, timeout).until(condition)


def talent_keyword_input(driver):
    return WebDriverWait(driver, SHORT_WAIT).until(
        EC.presence_of_element_located(
            (By.XPATH, "//label[.//span[normalize-space()='Kata kunci']]//input")
        )
    )


def talent_skill_input(driver):
    return WebDriverWait(driver, SHORT_WAIT).until(
        EC.presence_of_element_located(
            (By.XPATH, "//label[.//span[normalize-space()='Keterampilan']]//input")
        )
    )


def talent_day_select(driver):
    return WebDriverWait(driver, SHORT_WAIT).until(
        EC.presence_of_element_located(
            (By.XPATH, "//label[.//span[normalize-space()='Hari tersedia']]//select")
        )
    )


def set_input_value(element, value):
    element.click()
    element.send_keys(Keys.CONTROL, "a")
    element.send_keys(Keys.BACKSPACE)
    if value:
        element.send_keys(value)


def set_react_field(driver, element, value, timeout=SHORT_WAIT):
    """Set nilai input/textarea React dengan aman terhadap re-render.

    Strategi:
      1. Native value setter + event input (cepat, cocok untuk 1.000 karakter).
      2. Bila React mengembalikan nilainya (race dengan useEffect), ulangi.
      3. Fallback terakhir: clear + send_keys seperti input pengguna biasa.

    Modal "Tambah ke Shortlist" dapat me-reset catatan ketika daftar shortlist
    dari parent selesai dimuat, sehingga nilai harus diverifikasi ulang.
    """
    tag_name = (element.tag_name or "").lower()
    prototype = "HTMLTextAreaElement" if tag_name == "textarea" else "HTMLInputElement"

    def apply_native(current_element):
        driver.execute_script(
            "const el = arguments[0];"
            "const value = arguments[1];"
            f"const setter = Object.getOwnPropertyDescriptor(window.{prototype}.prototype, 'value').set;"
            # Kosongkan dulu agar React value tracker melihat perubahan.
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

    # Fallback: ketik seperti pengguna (lebih lambat, tetapi memicu onChange React).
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


def candidate_cards(driver):
    return driver.find_elements(By.CSS_SELECTOR, "main article")


def wait_for_candidate(driver, name, timeout=DEFAULT_TIMEOUT):
    def condition(d):
        if d.find_elements(By.CSS_SELECTOR, "div.animate-pulse"):
            return False
        return name.lower() in body_text(d).lower()

    WebDriverWait(driver, timeout).until(condition)


def wait_for_empty_state(driver, timeout=DEFAULT_TIMEOUT):
    def condition(d):
        if d.find_elements(By.CSS_SELECTOR, "div.animate-pulse"):
            return False
        text = body_text(d).lower()
        return "tidak ada kandidat yang sesuai" in text or "kandidat tidak ditemukan" in text

    WebDriverWait(driver, timeout).until(condition)


def reset_talent_filters(driver):
    buttons = driver.find_elements(By.XPATH, "//button[contains(normalize-space(.), 'Reset filter')]")
    if buttons:
        driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", buttons[0])
        buttons[0].click()
        wait_talent_search_settled(driver)


def find_card_by_name(driver, name):
    xpath = (
        "//main//article[.//a[contains(@href, '/merchant/talent-search/') "
        f"and contains(normalize-space(.), {xpath_attr_text(name)})]]"
    )
    return WebDriverWait(driver, DEFAULT_TIMEOUT).until(
        EC.presence_of_element_located((By.XPATH, xpath))
    )


def add_first_candidate_to_shortlist(driver, shortlist_name, note=None, keyword=None):
    """Tambahkan kandidat pertama (opsional setelah filter keyword) ke shortlist."""
    open_talent_search(driver)

    if keyword:
        set_input_value(talent_keyword_input(driver), keyword)
        wait_for_candidate(driver, keyword)

    cards = candidate_cards(driver)
    assert cards, "Tidak ada kartu kandidat untuk ditambahkan ke shortlist."

    card = cards[0]
    candidate_name = card.find_element(
        By.CSS_SELECTOR, "a[href^='/merchant/talent-search/']"
    ).text.strip()
    assert candidate_name, "Nama kandidat pada kartu tidak terbaca."

    shortlist_button = card.find_element(
        By.XPATH, ".//button[contains(normalize-space(.), 'Shortlist')]"
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", shortlist_button)
    shortlist_button.click()

    modal = WebDriverWait(driver, SHORT_WAIT).until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "div[role='dialog'][aria-labelledby='add-to-shortlist-title']")
        )
    )

    # Pastikan memakai tab "Shortlist yang ada".
    existing_tab = modal.find_element(By.XPATH, ".//button[normalize-space()='Shortlist yang ada']")
    existing_tab.click()

    select_el = WebDriverWait(modal, SHORT_WAIT).until(
        EC.presence_of_element_located((By.ID, "shortlist-existing"))
    )
    selected_option = None
    for option in select_el.find_elements(By.TAG_NAME, "option"):
        option_text = option.text.strip()
        if shortlist_name in option_text and "sudah ada" not in option_text:
            selected_option = option
            break

    assert selected_option is not None, (
        f"Shortlist '{shortlist_name}' tidak tersedia pada modal. Opsi: "
        f"{[o.text.strip() for o in select_el.find_elements(By.TAG_NAME, 'option')]}"
    )
    Select(select_el).select_by_value(selected_option.get_attribute("value"))

    if note:
        # Tunggu modal stabil: parent bisa saja baru selesai memuat daftar
        # shortlist dan memicu useEffect yang mengosongkan catatan.
        time.sleep(0.4)
        modal = driver.find_element(
            By.CSS_SELECTOR, "div[role='dialog'][aria-labelledby='add-to-shortlist-title']"
        )
        note_input = modal.find_element(By.ID, "shortlist-note")
        set_react_field(driver, note_input, note)
        assert note_input.get_attribute("value") == note, "Catatan gagal diisi pada modal."

    modal.find_element(By.XPATH, ".//button[@type='submit']").click()

    WebDriverWait(driver, DEFAULT_TIMEOUT).until(
        EC.invisibility_of_element_located(
            (By.CSS_SELECTOR, "div[role='dialog'][aria-labelledby='add-to-shortlist-title']")
        )
    )
    notice = WebDriverWait(driver, DEFAULT_TIMEOUT).until(
        EC.presence_of_element_located((By.CSS_SELECTOR, "div[role='status']"))
    )
    assert "berhasil ditambahkan" in notice.text.lower(), (
        f"Notifikasi tambah kandidat tidak sesuai: {notice.text!r}"
    )
    return candidate_name


# ---------------------------------------------------------------------------
# Utilitas halaman Shortlist
# ---------------------------------------------------------------------------
def open_shortlists(driver):
    open_path(driver, SHORTLISTS_PATH, expected_text="Shortlist Kandidat")
    WebDriverWait(driver, DEFAULT_TIMEOUT).until(
        lambda d: not d.find_elements(By.CSS_SELECTOR, "div.animate-pulse")
    )


def click_new_shortlist(driver):
    button = WebDriverWait(driver, SHORT_WAIT).until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(normalize-space(.), 'Shortlist Baru') or normalize-space()='Buat Shortlist']")
        )
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", button)
    button.click()


def shortlist_form_modal(driver):
    return WebDriverWait(driver, SHORT_WAIT).until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "div[role='dialog'][aria-labelledby='shortlist-form-title']")
        )
    )


def wait_shortlist_form_closed(driver):
    WebDriverWait(driver, DEFAULT_TIMEOUT).until(
        EC.invisibility_of_element_located(
            (By.CSS_SELECTOR, "div[role='dialog'][aria-labelledby='shortlist-form-title']")
        )
    )


def create_shortlist(driver, name, description=None, expect_success=True):
    """Buat shortlist dari halaman Shortlist. Mengembalikan nama shortlist."""
    open_shortlists(driver)
    click_new_shortlist(driver)
    modal = shortlist_form_modal(driver)

    name_input = modal.find_element(By.ID, "shortlist-name")
    name_input.clear()
    name_input.send_keys(name)
    assert name_input.get_attribute("value") == name, "Nama shortlist gagal diketik."

    if description:
        description_input = modal.find_element(By.ID, "shortlist-description")
        description_input.clear()
        description_input.send_keys(description)

    modal.find_element(By.XPATH, ".//button[@type='submit']").click()

    wait_shortlist_form_closed(driver)

    if expect_success:
        notice = WebDriverWait(driver, DEFAULT_TIMEOUT).until(
            EC.presence_of_element_located((By.CSS_SELECTOR, "div[role='status']"))
        )
        assert "berhasil" in notice.text.lower(), (
            f"Notifikasi buat shortlist tidak sesuai: {notice.text!r}"
        )
        wait_shortlist_detail(driver, name)

    return name


def select_shortlist(driver, name):
    xpath = f"//aside//button[contains(normalize-space(.), {xpath_attr_text(name)})]"
    button = WebDriverWait(driver, DEFAULT_TIMEOUT).until(
        EC.element_to_be_clickable((By.XPATH, xpath))
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", button)
    button.click()
    wait_shortlist_detail(driver, name)


def wait_shortlist_detail(driver, name, timeout=DEFAULT_TIMEOUT):
    def condition(d):
        if d.find_elements(By.CSS_SELECTOR, "div.animate-pulse"):
            return False
        if "memuat kandidat shortlist..." in body_text(d).lower():
            return False
        headers = d.find_elements(By.XPATH, "//section//h2")
        return any(header.text.strip() == name for header in headers)

    WebDriverWait(driver, timeout).until(condition)


def shortlist_item_article(driver, candidate_name):
    xpath = (
        "//main//section//article[.//a[contains(normalize-space(.), "
        f"{xpath_attr_text(candidate_name)})]]"
    )
    return WebDriverWait(driver, DEFAULT_TIMEOUT).until(
        EC.presence_of_element_located((By.XPATH, xpath))
    )


def wait_notice_contains(driver, needle, timeout=DEFAULT_TIMEOUT):
    needle = needle.lower()

    def condition(d):
        notices = d.find_elements(By.CSS_SELECTOR, "div[role='status']")
        return any(needle in notice.text.lower() for notice in notices)

    return WebDriverWait(driver, timeout).until(condition)


def update_candidate_note(driver, shortlist_name, candidate_name, note):
    """Buka modal Catatan pada kandidat dan simpan catatan baru."""
    open_shortlists(driver)
    select_shortlist(driver, shortlist_name)

    article = shortlist_item_article(driver, candidate_name)
    note_button = article.find_element(
        By.XPATH, ".//button[contains(normalize-space(.), 'Catatan')]"
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", note_button)
    note_button.click()

    modal = WebDriverWait(driver, SHORT_WAIT).until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "div[role='dialog'][aria-labelledby='edit-note-title']")
        )
    )
    note_input = modal.find_element(By.ID, "candidate-note")
    set_react_field(driver, note_input, note)
    assert note_input.get_attribute("value") == note, "Catatan tidak terisi utuh pada textarea."

    modal.find_element(By.XPATH, ".//button[@type='submit']").click()

    WebDriverWait(driver, DEFAULT_TIMEOUT).until(
        EC.invisibility_of_element_located(
            (By.CSS_SELECTOR, "div[role='dialog'][aria-labelledby='edit-note-title']")
        )
    )
    wait_notice_contains(driver, "catatan kandidat berhasil diperbarui")


# ---------------------------------------------------------------------------
# Bersih-bersih data uji melalui API (memakai token dari sessionStorage)
# ---------------------------------------------------------------------------
def api_json(driver, method, path, payload=None):
    token = driver.execute_script("return window.sessionStorage.getItem('pk_token');")
    if not token:
        return None

    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    request = urllib.request.Request(
        f"{API_BASE_URL}{path}",
        data=data,
        method=method,
        headers={
            "Accept": "application/json",
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}",
        },
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        raw = response.read().decode("utf-8")
        return json.loads(raw) if raw else None


def cleanup_test_shortlists(driver):
    """Hapus shortlist buatan suite ini agar run berikutnya tetap bersih."""
    response = api_json(driver, "GET", "/v1/merchant/shortlists")
    if not response:
        return

    for shortlist in response.get("data", []):
        name = str(shortlist.get("name", ""))
        shortlist_id = shortlist.get("id")
        if shortlist_id and name.startswith(TEST_SHORTLIST_PREFIX):
            try:
                api_json(driver, "DELETE", f"/v1/merchant/shortlists/{shortlist_id}")
            except urllib.error.HTTPError:
                pass


# ---------------------------------------------------------------------------
# Test case implementations
# ---------------------------------------------------------------------------
def tc_tsr_001_001_search_and_filter_skill_availability(driver):
    """TC.TSR.001.001 - Mencari & memfilter kandidat berdasarkan keterampilan + ketersediaan."""
    open_talent_search(driver)
    assert candidate_cards(driver), "Daftar kandidat awal kosong. Pastikan data mahasiswa sudah di-seed."

    # 1) Filter berdasarkan keterampilan. "React" dimiliki Budi Santoso
    #    pada DatabaseSeeder sehingga hasilnya deterministik.
    set_input_value(talent_skill_input(driver), "React")
    wait_for_candidate(driver, "Budi Santoso")

    cards = candidate_cards(driver)
    assert cards, "Filter keterampilan 'React' tidak menampilkan kandidat."
    card_text = cards[0].text.lower()
    assert "react" in card_text, f"Kartu hasil filter tidak memuat keterampilan yang dicari: {cards[0].text!r}"

    # 2) Filter ketersediaan waktu: pilih hari yang tercantum pada kartu kandidat.
    available_day = next(
        (day for day in AVAILABILITY_DAYS if day.lower() in card_text),
        None,
    )
    assert available_day is not None, (
        "Kartu kandidat tidak menampilkan ketersediaan hari. "
        "Jalankan CandidateFlowSeeder agar filter ketersediaan dapat diuji."
    )

    Select(talent_day_select(driver)).select_by_visible_text(available_day)
    wait_for_candidate(driver, "Budi Santoso")
    assert candidate_cards(driver), f"Filter ketersediaan '{available_day}' menghilangkan seluruh kandidat."

    # 3) Pastikan indikator filter aktif muncul.
    wait_body_contains(driver, "filter aktif")
    print(f"PASS TC.TSR.001.001 (keterampilan=React, hari={available_day})")


def tc_tsr_001_002_search_not_found(driver):
    """TC.TSR.001.002 - Pencarian kandidat dengan kata kunci yang tidak ada."""
    open_talent_search(driver)

    set_input_value(talent_keyword_input(driver), "Astronot123XYZ")
    wait_for_empty_state(driver)

    assert not candidate_cards(driver), "Seharusnya tidak ada kartu kandidat untuk kata kunci acak."
    page_text = body_text(driver).lower()
    assert "tidak ada kandidat yang sesuai" in page_text or "kandidat tidak ditemukan" in page_text, (
        f"Empty state tidak ditemukan. Isi halaman: {body_text(driver)[:500]!r}"
    )

    # Tidak boleh muncul error halaman (alert merah).
    alerts = driver.find_elements(By.CSS_SELECTOR, "main div[role='alert']")
    assert not alerts, f"Muncul error halaman saat pencarian kosong: {alerts[0].text!r}"

    reset_talent_filters(driver)
    print("PASS TC.TSR.001.002")


def tc_tsr_001_003_view_candidate_detail(driver):
    """TC.TSR.001.003 - Membuka detail profil kandidat lengkap."""
    open_talent_search(driver)

    set_input_value(talent_keyword_input(driver), "Budi Santoso")
    wait_for_candidate(driver, "Budi Santoso")

    card = find_card_by_name(driver, "Budi Santoso")
    profile_link = card.find_element(By.XPATH, ".//a[normalize-space()='Lihat Profil']")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", profile_link)
    profile_link.click()

    WebDriverWait(driver, DEFAULT_TIMEOUT).until(
        lambda d: current_path(d).startswith(f"{TALENT_SEARCH_PATH}/")
    )
    wait_body_contains(driver, "Profil Kandidat")
    wait_body_contains(driver, "Budi Santoso")

    # Ringkasan keterampilan.
    wait_body_contains(driver, "Laravel")
    wait_body_contains(driver, "React.js")

    # Riwayat pengalaman.
    wait_body_contains(driver, "Pengalaman Kerja & Organisasi")
    wait_body_contains(driver, "Crew Kasir & Pelayanan")

    # Portofolio.
    wait_body_contains(driver, "Portofolio")
    wait_body_contains(driver, "Sistem Pemesanan Menu Kasir Kafe (POS Web)")

    # Bagian pendukung lain pada halaman detail.
    wait_body_contains(driver, "Pendidikan")
    wait_body_contains(driver, "Ketersediaan Waktu")
    wait_body_contains(driver, "Daftar Shortlist")
    print("PASS TC.TSR.001.003")


def tc_tsr_002_001_create_shortlist(driver):
    """TC.TSR.002.001 - Membuat daftar shortlist baru yang valid."""
    name = f"{TEST_SHORTLIST_PREFIX} Barista {datetime.now().strftime('%H%M%S%f')}"
    description = "Shortlist otomatis untuk pengujian Selenium TUB-175."

    create_shortlist(driver, name, description)

    # Notifikasi sukses sudah diverifikasi di create_shortlist(); toast hanya
    # tampil sekitar 4 detik sehingga tidak diperiksa ulang di sini.
    wait_body_contains(driver, name)
    assert description in body_text(driver), "Deskripsi shortlist tidak tampil pada detail."
    print(f"PASS TC.TSR.002.001 ({name})")


def tc_tsr_002_002_empty_shortlist_name_validation(driver):
    """TC.TSR.002.002 - Validasi nama shortlist kosong."""
    open_shortlists(driver)
    click_new_shortlist(driver)
    modal = shortlist_form_modal(driver)

    name_input = modal.find_element(By.ID, "shortlist-name")
    name_input.clear()
    assert name_input.get_attribute("value") == ""

    modal.find_element(By.XPATH, ".//button[@type='submit']").click()

    error = WebDriverWait(driver, SHORT_WAIT).until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//div[@role='dialog'][@aria-labelledby='shortlist-form-title']"
                "//p[contains(normalize-space(.), 'Nama daftar shortlist wajib diisi')]",
            )
        )
    )
    assert "wajib diisi" in error.text.lower(), f"Pesan validasi tidak sesuai: {error.text!r}"

    # Modal tetap terbuka dan data tidak tersimpan.
    assert modal.is_displayed(), "Modal seharusnya tetap terbuka saat validasi gagal."

    modal.find_element(By.XPATH, ".//button[normalize-space()='Batal']").click()
    wait_shortlist_form_closed(driver)
    print("PASS TC.TSR.002.002")


def tc_tsr_002_003_add_candidate_with_note(driver):
    """TC.TSR.002.003 - Menambahkan kandidat + catatan evaluasi ke shortlist."""
    shortlist_name = f"{TEST_SHORTLIST_PREFIX} Kasir {datetime.now().strftime('%H%M%S%f')}"
    note = f"Portofolio rapi, cocok untuk wawancara. Uji otomatis {int(time.time())}."

    create_shortlist(driver, shortlist_name)
    candidate_name = add_first_candidate_to_shortlist(driver, shortlist_name, note=note)

    # Validasi hasil melalui halaman Shortlist.
    open_shortlists(driver)
    select_shortlist(driver, shortlist_name)
    wait_body_contains(driver, candidate_name)
    wait_body_contains(driver, note)

    article = shortlist_item_article(driver, candidate_name)
    assert note in article.text, (
        f"Catatan evaluasi tidak tersimpan pada kartu kandidat. Isi kartu: {article.text!r}"
    )
    print(f"PASS TC.TSR.002.003 ({candidate_name})")


def tc_tsr_002_004_note_max_1000_characters_bva(driver):
    """TC.TSR.002.004 - BVA batas maksimal 1.000 karakter catatan kandidat."""
    shortlist_name = f"{TEST_SHORTLIST_PREFIX} BVA {datetime.now().strftime('%H%M%S%f')}"
    create_shortlist(driver, shortlist_name)
    candidate_name = add_first_candidate_to_shortlist(driver, shortlist_name)

    note = ("CatatanBVA-" + ("x" * 1100))[:1000]
    assert len(note) == 1000

    open_shortlists(driver)
    select_shortlist(driver, shortlist_name)
    article = shortlist_item_article(driver, candidate_name)
    note_button = article.find_element(
        By.XPATH, ".//button[contains(normalize-space(.), 'Catatan')]"
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", note_button)
    note_button.click()

    modal = WebDriverWait(driver, SHORT_WAIT).until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "div[role='dialog'][aria-labelledby='edit-note-title']")
        )
    )
    note_input = modal.find_element(By.ID, "candidate-note")
    assert note_input.get_attribute("maxlength") == "1000", "Batas maxlength catatan bukan 1.000 karakter."

    set_react_field(driver, note_input, note)

    # Input harus diterima utuh (tidak terpotong) dan counter menunjukkan 1.000.
    assert note_input.get_attribute("value") == note
    wait_body_contains(driver, "1000 / 1.000 karakter", SHORT_WAIT)

    modal.find_element(By.XPATH, ".//button[@type='submit']").click()
    WebDriverWait(driver, DEFAULT_TIMEOUT).until(
        EC.invisibility_of_element_located(
            (By.CSS_SELECTOR, "div[role='dialog'][aria-labelledby='edit-note-title']")
        )
    )
    wait_notice_contains(driver, "catatan kandidat berhasil diperbarui")

    # Catatan penuh (termasuk karakter terakhir) tampil pada halaman.
    wait_body_contains(driver, note[-40:])
    print("PASS TC.TSR.002.004")


def tc_tsr_002_005_update_shortlist_name_and_note(driver):
    """TC.TSR.002.005 - Mengubah nama daftar shortlist dan catatan kandidat."""
    shortlist_name = f"{TEST_SHORTLIST_PREFIX} Ubah {datetime.now().strftime('%H%M%S%f')}"
    new_name = f"{shortlist_name} Revisi"
    initial_note = "Catatan awal sebelum diperbarui."
    updated_note = f"Catatan berhasil diperbarui melalui pengujian {int(time.time())}."

    create_shortlist(driver, shortlist_name)
    candidate_name = add_first_candidate_to_shortlist(driver, shortlist_name, note=initial_note)

    # 1) Ubah catatan kandidat.
    update_candidate_note(driver, shortlist_name, candidate_name, updated_note)
    wait_body_contains(driver, updated_note)

    # 2) Ubah nama shortlist.
    open_shortlists(driver)
    select_shortlist(driver, shortlist_name)
    edit_button = WebDriverWait(driver, SHORT_WAIT).until(
        EC.element_to_be_clickable((By.XPATH, "//button[@title='Ubah daftar shortlist']"))
    )
    edit_button.click()

    modal = shortlist_form_modal(driver)
    assert "Ubah Daftar Shortlist" in body_text(driver), "Modal edit shortlist tidak terbuka."

    name_input = modal.find_element(By.ID, "shortlist-name")
    name_input.clear()
    name_input.send_keys(new_name)
    assert name_input.get_attribute("value") == new_name

    description_input = modal.find_element(By.ID, "shortlist-description")
    description_input.clear()
    description_input.send_keys("Deskripsi shortlist hasil pembaruan otomatis.")

    modal.find_element(By.XPATH, ".//button[@type='submit']").click()
    wait_shortlist_form_closed(driver)
    wait_notice_contains(driver, "berhasil diperbarui")
    wait_shortlist_detail(driver, new_name)

    wait_body_contains(driver, new_name)
    wait_body_contains(driver, "Deskripsi shortlist hasil pembaruan otomatis.")
    print(f"PASS TC.TSR.002.005 ({new_name})")


def tc_tsr_002_006_cancel_shortlist_creation(driver):
    """TC.TSR.002.006 - Pembatalan pembuatan daftar shortlist."""
    cancelled_name = f"{TEST_SHORTLIST_PREFIX} Batal {datetime.now().strftime('%H%M%S%f')}"

    open_shortlists(driver)
    click_new_shortlist(driver)
    modal = shortlist_form_modal(driver)

    name_input = modal.find_element(By.ID, "shortlist-name")
    name_input.clear()
    name_input.send_keys(cancelled_name)
    assert name_input.get_attribute("value") == cancelled_name

    modal.find_element(By.XPATH, ".//button[normalize-space()='Batal']").click()
    wait_shortlist_form_closed(driver)

    assert cancelled_name not in body_text(driver), (
        "Data shortlist yang dibatalkan tetap muncul di halaman."
    )

    # Pastikan benar-benar tidak tersimpan melalui API.
    response = api_json(driver, "GET", "/v1/merchant/shortlists")
    names = [str(item.get("name", "")) for item in (response or {}).get("data", [])]
    assert cancelled_name not in names, (
        f"Shortlist yang dibatalkan ternyata tersimpan di database: {cancelled_name!r}"
    )
    print("PASS TC.TSR.002.006")


def tc_tsr_002_007_remove_candidate_from_shortlist(driver):
    """TC.TSR.002.007 - Menghapus kandidat dari daftar shortlist."""
    shortlist_name = f"{TEST_SHORTLIST_PREFIX} Hapus {datetime.now().strftime('%H%M%S%f')}"

    create_shortlist(driver, shortlist_name)
    candidate_name = add_first_candidate_to_shortlist(
        driver, shortlist_name, note="Kandidat akan dihapus pada pengujian ini."
    )

    open_shortlists(driver)
    select_shortlist(driver, shortlist_name)
    article = shortlist_item_article(driver, candidate_name)

    remove_button = article.find_element(
        By.XPATH, ".//button[@title='Hapus kandidat dari shortlist']"
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", remove_button)
    remove_button.click()

    modal = WebDriverWait(driver, SHORT_WAIT).until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "div[role='dialog'][aria-labelledby='remove-item-title']")
        )
    )
    assert candidate_name in modal.text, "Nama kandidat tidak tampil pada modal konfirmasi."

    modal.find_element(By.XPATH, ".//button[normalize-space()='Ya, Hapus']").click()

    WebDriverWait(driver, DEFAULT_TIMEOUT).until(
        EC.invisibility_of_element_located(
            (By.CSS_SELECTOR, "div[role='dialog'][aria-labelledby='remove-item-title']")
        )
    )
    wait_notice_contains(driver, "kandidat berhasil dihapus dari shortlist")
    wait_body_contains(driver, "Belum ada kandidat di shortlist ini")

    # Kartu kandidat harus benar-benar hilang dari detail shortlist.
    stale_articles = driver.find_elements(By.XPATH, "//main//section//article")
    visible_texts = " ".join(article.text for article in stale_articles)
    assert candidate_name not in visible_texts, (
        "Kartu kandidat masih tampil setelah dihapus dari shortlist."
    )
    print(f"PASS TC.TSR.002.007 ({candidate_name})")


# ---------------------------------------------------------------------------
# Registry test case + fixture pytest
# ---------------------------------------------------------------------------
TEST_CASES = {
    "TC.TSR.001.001": {
        "title": "Pencarian dan filter kandidat berdasarkan keterampilan & ketersediaan",
        "type": "Positive",
        "func": tc_tsr_001_001_search_and_filter_skill_availability,
    },
    "TC.TSR.001.002": {
        "title": "Pencarian kandidat tidak ditemukan (empty state)",
        "type": "Negative",
        "func": tc_tsr_001_002_search_not_found,
    },
    "TC.TSR.001.003": {
        "title": "Melihat detail profil lengkap kandidat",
        "type": "Positive",
        "func": tc_tsr_001_003_view_candidate_detail,
    },
    "TC.TSR.002.001": {
        "title": "Membuat daftar shortlist baru valid",
        "type": "Positive",
        "func": tc_tsr_002_001_create_shortlist,
    },
    "TC.TSR.002.002": {
        "title": "Validasi form buat shortlist dengan nama kosong",
        "type": "Negative",
        "func": tc_tsr_002_002_empty_shortlist_name_validation,
    },
    "TC.TSR.002.003": {
        "title": "Menambahkan kandidat dan catatan ke shortlist",
        "type": "Positive",
        "func": tc_tsr_002_003_add_candidate_with_note,
    },
    "TC.TSR.002.004": {
        "title": "BVA batas panjang karakter catatan kandidat (1.000)",
        "type": "Positive",
        "func": tc_tsr_002_004_note_max_1000_characters_bva,
    },
    "TC.TSR.002.005": {
        "title": "Mengubah nama daftar shortlist dan catatan kandidat",
        "type": "Positive",
        "func": tc_tsr_002_005_update_shortlist_name_and_note,
    },
    "TC.TSR.002.006": {
        "title": "Pembatalan pembuatan daftar shortlist",
        "type": "Positive",
        "func": tc_tsr_002_006_cancel_shortlist_creation,
    },
    "TC.TSR.002.007": {
        "title": "Menghapus kandidat dari daftar shortlist",
        "type": "Positive",
        "func": tc_tsr_002_007_remove_candidate_from_shortlist,
    },
}

CASE_IDS = list(TEST_CASES.keys())


@pytest.fixture(scope="session")
def driver():
    browser = create_driver()
    try:
        yield browser
    finally:
        time.sleep(1)
        browser.quit()


@pytest.fixture(autouse=True)
def cleanup_created_shortlists(driver):
    """Bersihkan shortlist QA setelah setiap test case."""
    yield
    try:
        cleanup_test_shortlists(driver)
    except (WebDriverException, urllib.error.URLError, TimeoutException):
        # Cleanup tidak boleh menggagalkan hasil test.
        pass


@pytest.mark.parametrize("case_id", CASE_IDS, ids=CASE_IDS)
def test_tub175_daftarkandidat(driver, case_id):
    case = TEST_CASES[case_id]
    login_merchant(driver)
    case["func"](driver)


def main():
    """Mode manual: jalankan seluruh test case tanpa pytest."""
    browser = create_driver()
    passed = 0
    failed = []
    try:
        login_merchant(browser)
        for case_id, case in TEST_CASES.items():
            print(f"\nRunning {case_id}: {case['title']}")
            try:
                case["func"](browser)
                passed += 1
            except Exception as exc:  # noqa: BLE001 - laporkan semua kegagalan
                failed.append((case_id, exc))
                print(f"FAILED {case_id}: {exc}")
            finally:
                try:
                    cleanup_test_shortlists(browser)
                except Exception:  # noqa: BLE001 - cleanup best effort
                    pass
    finally:
        time.sleep(1)
        browser.quit()

    print(f"\n{passed} passed, {len(failed)} failed")
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
