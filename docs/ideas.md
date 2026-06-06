## 🚀 Nama Aplikasi: "SuroboyoBiz-Agent: Automated Market Researcher"

### 🎯 Konsep Utama Aplikasi

Sebuah *dashboard* bisnis sederhana. User cuma memasukkan **1 Input Kosong (Lokasi & Jenis Bisnis)**, lalu begitu tombol diklik, aplikasi akan memicu **3 AI Agent mandiri** yang bekerja secara estafet (*Chaining/Pipeline*) untuk menghasilkan laporan bisnis matang.

---

### 🛠️ Struktur & Cara Kerja di Balik Layar (The Tech Stack)

Kamu bisa pakai **Python (FastAPI/Streamlit)** atau **TypeScript/Go** untuk *backend*-nya, dan UI super simpel (pake Tailwind CSS biasa).

Di dalam kodenya, kamu mensimulasikan **3 Agen** yang berjalan bergantian (Bisa pakai OpenAI API dengan *system prompt* berbeda atau framework seperti CrewAI/LangGraph):

1. **Agent 1: The Researcher (Si Pencari Data)**
* *Tugas:* Menerima input "Surabaya Timur" + "Coffee Shop". Dia bertugas melakukan simulasi *web searching* (atau panggil API Mock data/Google Maps API) untuk mendata 3 kompetitor di sana (misal: Jokopi MERR, Titik Koma Klampis, Warkop Modern).


2. **Agent 2: The Financial Strategist (Si Tukang Hitung HPP)**
* *Tugas:* Menerima data dari Agent 1. Dia otomatis menghitung berapa kisaran harga jual rata-rata kompetitor, lalu merekomendasikan target harga kopi kita agar masuk di kantong mahasiswa Unair/ITS/Ubaya.


3. **Agent 3: The Creative Marketer (Si Copywriter Lokal)**
* *Tugas:* Menerima analisis harga dari Agent 2. Dia bertugas membuat 1 ide nama menu unik + 1 kalimat promosi pakai **bahasa khas Suroboyoan** yang menarik buat mahasiswa.

---

### 🖥️ Desain UI Aplikasi (Apa yang Ditampilkan di Video Demo)

Buat UI-nya sekadar satu halaman bersih (Bisa pakai *dark mode* biar estetik khas *engineer*).

* **Bagian Atas (Input Form):**
* Dropdown Wilayah: `[ Surabaya Timur ]`
* Jenis Bisnis: `[ Coffee Shop / Kafe ]`
* Tombol: `[ JALANKAN AGEN AI ]`


* **Bagian Tengah (The Wow Effect - Progress Log):**
* Saat tombol diklik, tampilkan *log* teks berjalan otomatis ala terminal/hacker (ini bikin mahasiswa melongo):
* `[INFO] Agent 1: Menganalisis kawasan Surabaya Timur (MERR, Klampis, Gubeng)...`
* `[INFO] Agent 1: Menemukan kompetitor utama: Jokopi, Kopi Kenangan, Kafe Lokal X.`
* `[INFO] Agent 2: Menghitung rata-rata harga pasar... Menetapkan target HPP Rp 12.000.`
* `[INFO] Agent 3: Merancang strategi marketing berbasis budaya lokal...`
* `[SUCCESS] Workflow Selesai dalam 4.2 Detik!`


* **Bagian Bawah (Output Dashboard):**
* Muncul 3 kartu (*cards*) hasil kerja para agen tadi dengan rapi. Salah satu hasilnya menampilkan menu fiktif unik, misalnya: **"Kopi Susu Cuk! (Cokelat Susu Mantap - Harga Ramah Mahasiswa Kos)"**.



### 💡 Kenapa Konsep Ini Sempurna Buat Kamu?

* **Sisi Bisnis dapat:** Mahasiswa paham esensi *market research* dan automasi bisnis.
* **Sisi Engineering dapet banget:** Kamu menunjukkan kemampuan membangun sistem (*system architecture*), *chaining LLM*, dan logika berpikir seorang senior developer yang bisa menyelesaikan masalah nyata, bukan cuma sekadar pengguna *prompt text*.