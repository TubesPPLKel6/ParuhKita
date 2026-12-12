import os
import time

from selenium import webdriver
from selenium.common.exceptions import TimeoutException, WebDriverException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

BASE_URL = os.getenv("PARUHKITA_BASE_URL", "http://localhost:5173").rstrip("/")

MAHASISWA_ACCOUNT = {"email": "mahasiswa@paruhkita.test", "password": "password123"}
MERCHANT_ACCOUNT = {"email": "merchant@paruhkita.test", "password": "password123"}
ADMIN_ACCOUNT = {"email": "admin@paruhkita.test", "password": "password123"}

RUN_ID = str(int(time.time()))
BADGE_NAME = f"Badge Selenium {RUN_ID}"
CANCEL_REASON = f"Pembatalan uji Selenium {RUN_ID}"
DEFAULT_TIMEOUT = 60
CURRENT_ROLE = None


def create_driver():
    options = webdriver.ChromeOptions()
    options.add_argument("--window-size=1100,760")
    options.add_argument("--window-position=240,35")
    options.add_argument("--disable-gpu")
    options.add_argument("--disable-extensions")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--no-sandbox")
    return webdriver.Chrome(options=options)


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


def wait_app_ready(driver, timeout=DEFAULT_TIMEOUT):
    def _ready(d):
        txt = body_text(d).lower()
        return "memuat data..." not in txt and "memuat profil..." not in txt

    return WebDriverWait(driver, timeout).until(_ready)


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

    submit_btn = WebDriverWait(driver, 20).until(
        EC.presence_of_element_located(
            (
                By.XPATH,
                "//form//button[@type='submit' or contains(normalize-space(.), 'Masuk') or contains(normalize-space(.), 'Login')]"
                " | //button[@type='submit' or normalize-space()='Masuk' or normalize-space()='Login']",
            )
        )
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", submit_btn)
    pause(0.3)
    try:
        WebDriverWait(driver, 5).until(EC.element_to_be_clickable(submit_btn)).click()
    except WebDriverException:
        driver.execute_script("arguments[0].click();", submit_btn)

    try:
        WebDriverWait(driver, 45).until(lambda d: "/login" not in d.current_url)
        wait_app_ready(driver, 60)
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
    pause(1.5)


def has_badge_section(driver):
    return "tingkatan & badge akun" in body_text(driver).lower()


def open_student_profile(driver):
    login(driver, MAHASISWA_ACCOUNT["email"], MAHASISWA_ACCOUNT["password"], role_key="mahasiswa")
    if has_badge_section(driver):
        pause(1.0)
        return

    # 1. Klik link/tombol profil pada navbar tanpa memicu full page reload
    clicked = driver.execute_script(
        """
        const isVisible = (el) => {
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
        };

        const profileLink = Array.from(document.querySelectorAll('a[href]')).find((a) => {
            if (!isVisible(a)) return false;
            const href = (a.getAttribute('href') || '').toLowerCase();
            return href.includes('profil');
        });
        if (profileLink) {
            profileLink.click();
            return true;
        }

        const topMatches = Array.from(document.querySelectorAll('a, button, [role="button"], div, span')).filter((el) => {
            if (!isVisible(el)) return false;
            const rect = el.getBoundingClientRect();
            if (rect.top < 0 || rect.top > 110 || rect.height > 90) return false;
            const txt = (el.innerText || '').trim();
            if (!txt || txt.length > 40) return false;
            const lower = txt.toLowerCase();
            if (lower.includes('keluar') || lower.includes('logout') || lower.includes('paruhkita')) return false;
            return lower.includes('budi') || txt.startsWith('BS');
        });

        const directBtn = topMatches.find((el) => el.tagName === 'A' || el.tagName === 'BUTTON' || el.getAttribute('role') === 'button');
        if (directBtn) {
            directBtn.click();
            return true;
        }

        for (const el of topMatches) {
            let cur = el;
            while (cur && cur !== document.body) {
                const style = window.getComputedStyle(cur);
                if (cur.tagName === 'A' || cur.tagName === 'BUTTON' || style.cursor === 'pointer' || typeof cur.onclick === 'function') {
                    cur.click();
                    return true;
                }
                cur = cur.parentElement;
            }
        }
        return false;
        """
    )

    if clicked:
        pause(1.0)
        dropdown_items = driver.find_elements(
            By.XPATH,
            "//a[contains(translate(@href, 'PROFIL', 'profil'), 'profil') or contains(normalize-space(.), 'Profil')]"
            " | //button[contains(normalize-space(.), 'Profil')]",
        )
        for item in dropdown_items:
            txt = (item.text or "").strip().lower()
            if item.is_displayed() and "keluar" not in txt:
                driver.execute_script("arguments[0].click();", item)
                break

    if current_path(driver) != "/profil" and not has_badge_section(driver):
        spa_open(driver, "/profil")

    # 2. Tunggu antrean API profil selesai tanpa menembak reload berlapis ke php artisan serve
    try:
        wait_app_ready(driver, 30)
        WebDriverWait(driver, 25).until(has_badge_section)
        pause(1.0)
        return
    except TimeoutException:
        # Satu kali refresh jika fetch awal sempat tersendat saat mulai merekam
        driver.refresh()
        wait_app_ready(driver, 60)
        WebDriverWait(driver, 45).until(has_badge_section)
        pause(1.0)


def open_admin_badges(driver):
    login(driver, ADMIN_ACCOUNT["email"], ADMIN_ACCOUNT["password"], role_key="admin")
    spa_open(driver, "/admin/badges")
    wait_app_ready(driver, 45)
    try:
        wait_body_contains(driver, "kelola badge", 15)
    except TimeoutException:
        driver.get(f"{BASE_URL}/admin/badges")
        wait_app_ready(driver, 45)
        wait_body_contains(driver, "kelola badge", 25)
    wait_body_not_contains(driver, "memuat jenis badge...", 45)
    pause(1.0)


def open_master_tab(driver):
    btn = WebDriverWait(driver, 20).until(
        EC.element_to_be_clickable((By.XPATH, "//button[normalize-space()='Master Jenis Badge']"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", btn)
    pause(0.4)
    btn.click()
    wait_body_contains(driver, "master jenis badge & tingkatan", 20)
    pause(1.0)


def open_achievements_tab(driver):
    btn = WebDriverWait(driver, 20).until(
        EC.element_to_be_clickable((By.XPATH, "//button[normalize-space()='Pencapaian Mahasiswa']"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", btn)
    pause(0.4)
    btn.click()
    wait_body_contains(driver, "pencapaian mahasiswa", 20)
    wait_body_not_contains(driver, "memuat pencapaian mahasiswa...", 45)
    pause(1.0)


def find_badge_row(driver, badge_name, timeout=25):
    return WebDriverWait(driver, timeout).until(
        EC.presence_of_element_located((By.XPATH, f"//tr[.//strong[normalize-space()='{badge_name}']]"))
    )


def tc_bdg_001_mahasiswa_rank_and_badges(driver):
    print("Running TC.BDG.001: Mahasiswa melihat rank dan badge di profil")
    open_student_profile(driver)

    rank_pills = WebDriverWait(driver, 25).until(
        EC.presence_of_all_elements_located((By.XPATH, "//span[contains(normalize-space(.), 'Lv')]"))
    )
    navbar_rank = [el for el in rank_pills if el.is_displayed()]
    assert navbar_rank, "Pill rank 'Lv' tidak terlihat di halaman profil/navbar."
    rank_text = navbar_rank[0].text.strip()
    assert "Lv" in rank_text, f"Teks rank tidak memuat 'Lv': {rank_text}"

    badge_heading = WebDriverWait(driver, 20).until(
        EC.presence_of_element_located(
            (
                By.XPATH,
                "//*[self::h1 or self::h2 or self::h3 or self::h4 or self::p or self::span]"
                "[contains(normalize-space(.), 'Tingkatan & Badge Akun')]",
            )
        )
    )
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", badge_heading)
    pause(1.0)

    text = body_text(driver).lower()
    assert "lencana" in text or "badge" in text, "Daftar lencana/badge tidak ditemukan di profil."
    assert "profesional" in text, "Badge tingkatan tertinggi 'Profesional' tidak ditemukan di profil."

    badge_card = badge_heading.find_element(
        By.XPATH,
        "./ancestor::*[self::section or self::article or self::div[contains(@class,'rounded') or contains(@class,'border')]][1]",
    )
    card_svgs = badge_card.find_elements(By.TAG_NAME, "svg")
    card_labels = [
        el.text.strip()
        for el in badge_card.find_elements(By.XPATH, ".//*[self::p or self::span or self::h4]")
        if el.text.strip() and "tingkatan & badge akun" not in el.text.strip().lower()
    ]
    assert len(card_svgs) > 0 and len(card_labels) > 0, "Ikon dan nama badge ringkas tidak ditemukan di kartu profil."
    print(f"  Rank tampil: {rank_text} | Item badge ditemukan: {len(card_labels)}")
    pause(1.5)
    print("PASS TC.BDG.001")


def tc_bdg_002_admin_create_badge(driver):
    print("Running TC.BDG.002: Admin membuat jenis badge baru")
    open_admin_badges(driver)
    open_master_tab(driver)

    create_btn = WebDriverWait(driver, 20).until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(normalize-space(.), 'Buat Jenis Badge')]"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", create_btn)
    pause(0.5)
    create_btn.click()

    WebDriverWait(driver, 20).until(EC.visibility_of_element_located((By.ID, "badge-modal-title")))
    pause(1.0)

    name_input = WebDriverWait(driver, 15).until(
        EC.element_to_be_clickable((By.XPATH, "//label[.//span[contains(normalize-space(.), 'Nama Badge')]]//input"))
    )
    name_input.clear()
    pause(0.3)
    name_input.send_keys(BADGE_NAME)
    pause(0.8)

    desc_input = driver.find_element(By.XPATH, "//label[.//span[contains(normalize-space(.), 'Deskripsi Badge')]]//textarea")
    desc_input.clear()
    pause(0.3)
    desc_input.send_keys("Badge otomatis dibuat oleh Selenium untuk pengujian admin.")
    pause(0.8)

    tier_input = driver.find_element(By.XPATH, "//label[.//span[contains(normalize-space(.), 'Tingkatan (Level)')]]//input")
    tier_input.clear()
    pause(0.2)
    tier_input.send_keys("99")
    pause(0.6)

    criteria_select = Select(
        driver.find_element(By.XPATH, "//label[.//span[contains(normalize-space(.), 'Jenis Kriteria')]]//select")
    )
    criteria_select.select_by_value("completed_part_times")
    pause(0.8)

    target_input = driver.find_element(By.XPATH, "//label[.//span[contains(normalize-space(.), 'Target Kriteria')]]//input")
    target_input.clear()
    pause(0.2)
    target_input.send_keys("99")
    pause(0.6)

    color_btn = WebDriverWait(driver, 15).until(
        EC.element_to_be_clickable((By.XPATH, "//button[@role='radio' and @title='Hijau Emerald']"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", color_btn)
    pause(0.3)
    color_btn.click()
    pause(0.6)

    icon_btn = WebDriverWait(driver, 15).until(
        EC.element_to_be_clickable((By.XPATH, "//button[@role='radio' and .//span[normalize-space()='Piala']]"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", icon_btn)
    pause(0.3)
    icon_btn.click()
    pause(0.8)

    submit_btn = driver.find_element(By.XPATH, "//button[@type='submit' and contains(normalize-space(.), 'Simpan Badge')]")
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", submit_btn)
    pause(0.4)
    submit_btn.click()

    wait_body_contains(driver, BADGE_NAME, 30)
    wait_body_not_contains(driver, "menyimpan...", 30)
    pause(1.2)
    find_badge_row(driver, BADGE_NAME, 20)
    print("PASS TC.BDG.002")


def tc_bdg_003_admin_delete_badge(driver):
    print("Running TC.BDG.003: Admin menghapus jenis badge uji")
    open_admin_badges(driver)
    open_master_tab(driver)

    row = find_badge_row(driver, BADGE_NAME, 25)
    delete_btn = row.find_element(By.XPATH, ".//button[contains(normalize-space(.), 'Hapus')]")
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", delete_btn)
    pause(0.5)
    delete_btn.click()

    title_el = WebDriverWait(driver, 20).until(EC.visibility_of_element_located((By.ID, "confirm-delete-title")))
    wait_body_contains(driver, "hapus jenis badge?", 15)
    pause(1.0)

    modal_box = title_el.find_element(By.XPATH, "./ancestor::div[count(.//button) >= 2][1]")
    confirm_btn = modal_box.find_element(
        By.XPATH,
        ".//button[not(contains(normalize-space(.), 'Batal')) and not(@aria-label='Tutup')]",
    )
    driver.execute_script("arguments[0].click();", confirm_btn)

    wait_body_not_contains(driver, BADGE_NAME, 30)
    wait_body_contains(driver, "berhasil dihapus", 20)
    pause(1.2)
    rows = driver.find_elements(By.XPATH, f"//tr[.//strong[normalize-space()='{BADGE_NAME}']]")
    assert len(rows) == 0, f"Badge uji masih ditemukan di tabel setelah dihapus: {BADGE_NAME}"
    print("PASS TC.BDG.003")


def tc_bdg_004_admin_cancel_validation_negative(driver):
    print("Running TC.BDG.004: Validasi pembatalan pencapaian tanpa alasan")
    open_admin_badges(driver)
    open_achievements_tab(driver)

    budi_row = WebDriverWait(driver, 25).until(
        EC.presence_of_element_located(
            (By.XPATH, "//tr[contains(normalize-space(.), 'Budi') and .//button[contains(normalize-space(.), 'Batalkan')]]")
        )
    )
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", budi_row)
    pause(0.8)

    cancel_btn = budi_row.find_element(By.XPATH, ".//button[contains(normalize-space(.), 'Batalkan')]")
    cancel_btn.click()

    cancel_title = WebDriverWait(driver, 20).until(EC.visibility_of_element_located((By.ID, "cancel-achievement-title")))
    wait_body_contains(driver, "alasan pembatalan", 15)
    pause(1.0)

    cancel_modal = cancel_title.find_element(By.XPATH, "./ancestor::div[count(.//button) >= 2][1]")
    reason_input = cancel_modal.find_element(By.TAG_NAME, "textarea")
    reason_input.clear()
    pause(0.5)

    confirm_btn = cancel_modal.find_element(
        By.XPATH, ".//button[contains(normalize-space(.), 'Konfirmasi Pembatalan')]"
    )
    assert confirm_btn.get_attribute("disabled") is not None, "Tombol Konfirmasi Pembatalan seharusnya disabled saat alasan kosong."

    reason_input.send_keys("   ")
    pause(0.6)
    assert confirm_btn.get_attribute("disabled") is not None, "Tombol Konfirmasi Pembatalan seharusnya tetap disabled saat alasan hanya spasi."

    close_btn = cancel_modal.find_element(
        By.XPATH, ".//button[contains(normalize-space(.), 'Batal') or @aria-label='Tutup']"
    )
    driver.execute_script("arguments[0].click();", close_btn)
    WebDriverWait(driver, 15).until(
        EC.invisibility_of_element_located((By.ID, "cancel-achievement-title"))
    )
    pause(1.0)
    print("PASS TC.BDG.004")


def tc_bdg_005_admin_cancel_and_student_notification(driver):
    print("Running TC.BDG.005: Admin batalkan pencapaian dan mahasiswa menerima notifikasi")
    open_admin_badges(driver)
    open_achievements_tab(driver)

    budi_row = WebDriverWait(driver, 25).until(
        EC.presence_of_element_located(
            (By.XPATH, "//tr[contains(normalize-space(.), 'Budi') and .//button[contains(normalize-space(.), 'Batalkan')]]")
        )
    )
    badge_cells = budi_row.find_elements(By.XPATH, ".//div[contains(@class,'admin-badge-earned-cell')]//span")
    if badge_cells and badge_cells[0].text.strip():
        badge_name = badge_cells[0].text.strip()
    else:
        badge_name = budi_row.find_elements(By.TAG_NAME, "td")[1].text.splitlines()[0].strip()
    assert badge_name, "Nama badge pada baris pencapaian Budi tidak ditemukan."
    print(f"  Badge yang akan dibatalkan: {badge_name}")

    cancel_btn = budi_row.find_element(By.XPATH, ".//button[contains(normalize-space(.), 'Batalkan')]")
    driver.execute_script("arguments[0].scrollIntoView({block:'center'});", cancel_btn)
    pause(0.5)
    cancel_btn.click()

    cancel_title = WebDriverWait(driver, 20).until(EC.visibility_of_element_located((By.ID, "cancel-achievement-title")))
    pause(0.8)

    cancel_modal = cancel_title.find_element(By.XPATH, "./ancestor::div[count(.//button) >= 2][1]")
    reason_input = cancel_modal.find_element(By.TAG_NAME, "textarea")
    reason_input.clear()
    pause(0.3)
    reason_input.send_keys(CANCEL_REASON)
    pause(1.0)

    confirm_btn = cancel_modal.find_element(
        By.XPATH, ".//button[contains(normalize-space(.), 'Konfirmasi Pembatalan')]"
    )
    assert confirm_btn.get_attribute("disabled") is None, "Tombol Konfirmasi Pembatalan masih disabled padahal alasan sudah diisi."
    driver.execute_script("arguments[0].click();", confirm_btn)

    wait_body_contains(driver, "berhasil dibatalkan", 25)
    wait_body_not_contains(driver, "membatalkan...", 25)
    pause(1.2)

    open_student_profile(driver)
    page_text = body_text(driver)
    assert "tingkatan & badge akun" in page_text.lower(), "Kartu badge profil tidak ditemukan."

    notif_triggers = [
        el
        for el in driver.find_elements(
            By.XPATH,
            "//a[contains(@href, 'notifikasi')] | //button[contains(normalize-space(.), 'Notifikasi')]",
        )
        if el.is_displayed()
    ]
    if notif_triggers:
        driver.execute_script("arguments[0].click();", notif_triggers[0])
    else:
        spa_open(driver, "/notifikasi")
    wait_app_ready(driver, 45)
    try:
        wait_body_contains(driver, "notifikasi", 15)
    except TimeoutException:
        driver.get(f"{BASE_URL}/notifikasi")
        wait_app_ready(driver, 45)
        wait_body_contains(driver, "notifikasi", 20)
    wait_body_contains(driver, "pencapaian badge", 25)
    wait_body_contains(driver, CANCEL_REASON, 30)
    pause(1.5)

    notif_text = body_text(driver).lower()
    assert "dibatalkan" in notif_text, "Pesan pembatalan tidak ditemukan di notifikasi mahasiswa."
    assert CANCEL_REASON.lower() in notif_text, "Alasan pembatalan admin tidak ditemukan di notifikasi mahasiswa."
    print("PASS TC.BDG.005")


def main():
    driver = create_driver()
    try:
        tc_bdg_001_mahasiswa_rank_and_badges(driver)
        tc_bdg_002_admin_create_badge(driver)
        tc_bdg_003_admin_delete_badge(driver)
        tc_bdg_004_admin_cancel_validation_negative(driver)
        tc_bdg_005_admin_cancel_and_student_notification(driver)
        print("=== SEMUA TEST BADGE SELESAI: PASS ===")
    finally:
        time.sleep(2)
        driver.quit()


if __name__ == "__main__":
    main()