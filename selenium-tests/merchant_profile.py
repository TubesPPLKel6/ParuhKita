import base64
import os
import tempfile
import unittest

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait


BASE_URL = os.getenv("PARUHKITA_BASE_URL", "http://localhost:5173").rstrip("/")
MERCHANT_EMAIL = os.getenv("PARUHKITA_MERCHANT_EMAIL", "merchant@paruhkita.test")
MERCHANT_PASSWORD = os.getenv("PARUHKITA_MERCHANT_PASSWORD", "password123")
WAIT_SECONDS = 20
PROFILE_FORM = "//h1[normalize-space()='Profil Usaha Merchant']/ancestor::form"
PNG_1X1 = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/"
    "iZk9HQAAAABJRU5ErkJggg=="
)


class MerchantProfileTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        options = webdriver.EdgeOptions()
        if os.getenv("SELENIUM_HEADLESS") == "1":
            options.add_argument("--headless=new")
        cls.driver = webdriver.Edge(options=options)
        cls.driver.set_window_size(1440, 1000)
        cls.wait = WebDriverWait(cls.driver, WAIT_SECONDS)
        cls._login()

    @classmethod
    def tearDownClass(cls):
        cls.driver.quit()

    @classmethod
    def _login(cls):
        cls.driver.get(f"{BASE_URL}/login")
        cls.driver.delete_all_cookies()
        cls.driver.execute_script(
            "window.localStorage.clear(); window.sessionStorage.clear();"
        )
        cls.driver.refresh()
        email = cls.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, "input[type='email']"))
        )
        email.send_keys(MERCHANT_EMAIL)
        cls.driver.find_element(By.CSS_SELECTOR, "input[type='password']").send_keys(
            MERCHANT_PASSWORD
        )
        cls.driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
        cls.wait.until(lambda driver: "/login" not in driver.current_url)

    def setUp(self):
        self.driver.get(f"{BASE_URL}/merchant/profile")
        self.wait.until(
            EC.visibility_of_element_located(
                (By.CSS_SELECTOR, "input[name='namaUsaha']")
            )
        )
        self.wait.until(
            lambda driver: driver.find_element(
                By.CSS_SELECTOR, "input[name='namaUsaha']"
            ).is_enabled()
        )
        self.original_profile = {
            field: self.driver.find_element(By.NAME, field).get_attribute("value")
            for field in ("namaUsaha", "telepon", "email")
        }
        self.original_profile["kategori"] = Select(
            self.driver.find_element(By.NAME, "kategori")
        ).first_selected_option.text
        self.original_profile["deskripsi"] = self.driver.find_element(
            By.NAME, "deskripsi"
        ).get_attribute("value")
        self.original_profile["alamat"] = self.driver.find_element(
            By.NAME, "alamat"
        ).get_attribute("value")
        self.original_facilities = self._facility_values()

    def tearDown(self):
        self._restore_profile()

    def _profile_form(self):
        return self.driver.find_element(By.XPATH, PROFILE_FORM)

    def _facility_values(self):
        values = []
        for name_input in self.driver.find_elements(
            By.CSS_SELECTOR, "input[aria-label='Nama fasilitas'][required]"
        ):
            row = name_input.find_element(
                By.XPATH, "./ancestor::div[contains(@class, 'grid')][1]"
            )
            values.append(
                {
                    "name": name_input.get_attribute("value"),
                    "category": Select(
                        row.find_element(
                            By.CSS_SELECTOR, "select[aria-label='Kategori fasilitas']"
                        )
                    ).first_selected_option.get_attribute("value"),
                    "description": row.find_element(
                        By.CSS_SELECTOR, "input[aria-label='Keterangan fasilitas']"
                    ).get_attribute("value"),
                }
            )
        return values

    def _set_field(self, name, value):
        field = self.driver.find_element(By.NAME, name)
        field.clear()
        field.send_keys(value)

    def _fill_valid_profile(self, description):
        self._set_field("namaUsaha", "PT Teknologi Nusantara")
        Select(self.driver.find_element(By.NAME, "kategori")).select_by_visible_text(
            "Retail & Toko"
        )
        self._set_field("deskripsi", description)
        self._set_field("telepon", "081234567890")
        self._set_field("email", self.original_profile["email"])
        self._set_field("alamat", "Jl. Merdeka No. 10, Bandung")

    def _save_profile(self):
        form = self._profile_form()
        form.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
        self.wait.until(
            lambda driver: any(
                "berhasil" in notice.text.lower()
                for notice in self._profile_form().find_elements(
                    By.CSS_SELECTOR, "[role='status']"
                )
            )
        )

    def _reload_profile(self):
        self.driver.refresh()
        self.wait.until(
            EC.visibility_of_element_located(
                (By.CSS_SELECTOR, "input[name='namaUsaha']")
            )
        )
        self.wait.until(
            lambda driver: driver.find_element(
                By.CSS_SELECTOR, "input[name='namaUsaha']"
            ).is_enabled()
        )

    def _add_facility(self, name):
        field = self.driver.find_element(
            By.CSS_SELECTOR, "input[placeholder='Nama fasilitas']"
        )
        field.send_keys(name)
        self.driver.find_element(
            By.XPATH, "//button[normalize-space()='Tambah fasilitas']"
        ).click()

    def _restore_profile(self):
        self._reload_profile()
        for field in ("namaUsaha", "telepon", "email", "deskripsi", "alamat"):
            self._set_field(field, self.original_profile[field])
        Select(self.driver.find_element(By.NAME, "kategori")).select_by_visible_text(
            self.original_profile["kategori"]
        )

        rows = self.driver.find_elements(
            By.CSS_SELECTOR, "input[aria-label='Nama fasilitas'][required]"
        )
        for name_input in rows:
            row = name_input.find_element(
                By.XPATH, "./ancestor::div[contains(@class, 'grid')][1]"
            )
            row.find_element(By.XPATH, ".//button[normalize-space()='Hapus']").click()

        for facility in self.original_facilities:
            self._add_facility(facility["name"])
            rows = self.driver.find_elements(
                By.CSS_SELECTOR, "input[aria-label='Nama fasilitas'][required]"
            )
            row = rows[-1].find_element(
                By.XPATH, "./ancestor::div[contains(@class, 'grid')][1]"
            )
            Select(
                row.find_element(
                    By.CSS_SELECTOR, "select[aria-label='Kategori fasilitas']"
                )
            ).select_by_value(facility["category"])
            row.find_element(
                By.CSS_SELECTOR, "input[aria-label='Keterangan fasilitas']"
            ).send_keys(facility["description"])
        self._save_profile()

    def test_TC_MPR_001_001_save_complete_profile(self):
        self._fill_valid_profile("Perusahaan teknologi dan layanan retail Indonesia.")
        self._save_profile()
        self._reload_profile()
        self.assertEqual(
            self.driver.find_element(By.NAME, "namaUsaha").get_attribute("value"),
            "PT Teknologi Nusantara",
        )

    def test_TC_MPR_001_002_require_business_name(self):
        self._fill_valid_profile("Deskripsi perusahaan valid untuk pengujian.")
        name = self.driver.find_element(By.NAME, "namaUsaha")
        name.clear()
        self.assertTrue(
            self.driver.execute_script(
                "return arguments[0].validity.valueMissing", name
            )
        )
        self.assertFalse(
            self.driver.execute_script(
                "return arguments[0].form.checkValidity()", name
            )
        )
        self.assertEqual(
            self._profile_form().find_elements(By.CSS_SELECTOR, "[role='status']"), []
        )

    def test_TC_MPR_001_003_accept_29_character_description(self):
        self._fill_valid_profile("D" * 29)
        self._save_profile()
        self._reload_profile()
        self.assertEqual(
            self.driver.find_element(By.NAME, "deskripsi").get_attribute("value"),
            "D" * 29,
        )

    def test_TC_MPR_001_004_accept_30_character_description(self):
        self._fill_valid_profile("D" * 30)
        self._save_profile()
        self._reload_profile()
        self.assertEqual(
            self.driver.find_element(By.NAME, "deskripsi").get_attribute("value"),
            "D" * 30,
        )

    def test_TC_MPR_002_001_add_one_workplace_facility(self):
        self._fill_valid_profile("Deskripsi perusahaan valid untuk pengujian.")
        self._add_facility("Asuransi Kesehatan")
        self.assertIn(
            "Asuransi Kesehatan",
            [item["name"] for item in self._facility_values()],
        )
        self._save_profile()
        self._reload_profile()
        self.assertIn(
            "Asuransi Kesehatan",
            [item["name"] for item in self._facility_values()],
        )

    def test_TC_MPR_002_002_add_multiple_workplace_facilities(self):
        self._fill_valid_profile("Deskripsi perusahaan valid untuk pengujian.")
        self._add_facility("Kerja Hybrid")
        self._add_facility("Makan Siang Gratis")
        self._save_profile()
        self._reload_profile()
        saved_names = [item["name"] for item in self._facility_values()]
        self.assertIn("Kerja Hybrid", saved_names)
        self.assertIn("Makan Siang Gratis", saved_names)

    def test_TC_MPR_003_001_reject_pdf_as_business_logo(self):
        self._fill_valid_profile("Deskripsi perusahaan valid untuk pengujian.")
        with tempfile.TemporaryDirectory(prefix="paruhkita_profile_") as folder:
            pdf_path = os.path.join(folder, "logo_perusahaan.pdf")
            with open(pdf_path, "wb") as pdf:
                pdf.write(b"%PDF-1.4\nParuhKita invalid logo test\n")
            self.driver.find_elements(By.CSS_SELECTOR, "input[type='file']")[0].send_keys(
                pdf_path
            )
            self._profile_form().find_element(
                By.CSS_SELECTOR, "button[type='submit']"
            ).click()
            alert = self.wait.until(
                EC.visibility_of_element_located(
                    (By.XPATH, f"{PROFILE_FORM}//div[@role='alert']")
                )
            )
            self.assertTrue(alert.text.strip())
            self.assertEqual(
                self._profile_form().find_elements(
                    By.CSS_SELECTOR, "[role='status']"
                ),
                [],
            )

    def test_TC_MPR_003_002_upload_valid_png_logo(self):
        self._fill_valid_profile("Deskripsi perusahaan valid untuk pengujian.")
        with tempfile.TemporaryDirectory(prefix="paruhkita_profile_") as folder:
            png_path = os.path.join(folder, "logo_perusahaan.png")
            with open(png_path, "wb") as png:
                png.write(PNG_1X1)
            self.driver.find_elements(By.CSS_SELECTOR, "input[type='file']")[0].send_keys(
                png_path
            )
            self._save_profile()
        self.assertTrue(
            self._profile_form().find_elements(
                By.CSS_SELECTOR, "img[alt='Logo usaha']"
            )
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
