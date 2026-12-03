const express = require("express");
const router = express.Router();
const db = require("../config/db");
const getGeminiRecommendation = require("../utils/gemini.js");

const {
  calculateBMR,
  calculateTDEE,
  recommendCalories,
} = require("../utils/calorieCalculator");

// Route GET Halaman Utama
router.get('/', (req, res) => {
  res.render('home', {
    title: 'Beranda',
    user: req.session.user || null,
  });
});

// Route GET /start => Cek login sebelum ke kalkulator
router.get("/start", (req, res) => {
  if (!req.session.user) {
    req.session.redirectAfterLogin = "/index";
    return res.redirect("/login");
  }
  res.redirect("/index");
});

// Route GET Halaman Kalkulator
router.get("/index", (req, res) => {
  if (!req.session.user) return res.redirect("/login");
  res.render("index", { user: req.session.user });
});

// Route POST untuk Hitung Kalori dan Simpan ke DB
router.post("/calculate", async (req, res) => {
  const name = req.session.user?.name;
  const { age, gender, height, weight, goal, activity } = req.body;

  if (!name || !age || !gender || !height || !weight || !goal || !activity) {
    return res.status(400).send("Semua data wajib diisi.");
  }

  const bmr = calculateBMR(gender, weight, height, age);
  const tdee = calculateTDEE(bmr, activity);
  const recommended = recommendCalories(tdee, goal);

  const userId = req.session.user?.id;

  try{
      const prompt = `Berikut ini adalah data pengguna:
                      - Umur: ${age} tahun
                      - Jenis kelamin: ${gender}
                      - Tinggi badan: ${height} cm
                      - Berat badan: ${weight} kg
                      - Tujuan: ${goal === 'lose' ? 'menurunkan berat badan' : goal === 'gain' ? 'menaikkan berat badan' : 'menjaga berat badan'}
                      - Tingkat aktivitas: ${activity}

                    Buatkan rekomendasi gaya hidup sehat berdasarkan data tersebut.

                    Tampilkan hasil dengan urutan seperti ini dan gaya bahasa yang ramah namun tetap profesional. Formatkan teks agar mudah dibaca langsung di halaman website HTML, tanpa simbol bintang, tanpa markdown, tanpa bold, italic, atau bullet seperti * atau ** atau tanda dash ganda.

                    Gunakan struktur berikut (gunakan penomoran dan strip biasa saja, tanpa penebalan):

                    Berikut beberapa saran dari Dietify:

                    1. Rekomendasi makanan dan minuman:
                    - Sebutkan 3 hingga 5 makanan sehat yang sesuai dengan tujuan pengguna, disertai alasannya
                    - Tambahkan 2 atau 3 minuman sehat yang mendukung gaya hidup sehat

                    2. Rekomendasi olahraga:
                    - Berikan 2 hingga 3 jenis olahraga yang cocok dengan tingkat aktivitas dan tujuan pengguna, serta saran durasi atau frekuensinya

                    3. Tips singkat:
                    - Berikan 2 atau 3 tips praktis seputar gaya hidup sehat yang mudah diterapkan sehari-hari

                    - Berikan motivasi singkat yang membangun semangat pengguna untuk konsisten menjalani gaya hidup sehat

                    Tulis seperti artikel profesional. Jangan gunakan simbol *, **, tanda bold, italic, atau heading markdown sama sekali.`;

    // Panggil Gemini API SDK
    const suggestion = await getGeminiRecommendation(prompt);

    // Simpan ke DB
    await db.execute(
      `INSERT INTO calculations 
      (user_id, name, age, gender, height, weight, goal, activity, bmr, tdee, recommended, suggestion) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, name, age, gender, height, weight, goal, activity, bmr, tdee, recommended, suggestion]
    );

    res.render("result", {
      name,
      bmr: bmr.toFixed(2),
      tdee: tdee.toFixed(2),
      recommended: recommended.toFixed(2),
      goal,
      suggestion,
    });
  } catch (err) {
    console.error("Error saat menyimpan data atau memanggil Gemini API:", err);
    res.status(500).send("Terjadi kesalahan saat menyimpan data atau memanggil AI.");
  }
});

// Route GET untuk Riwayat Diet
router.get("/history", async (req, res) => {
  const userId = req.session.user?.id;
  if (!userId) return res.redirect("/login");

  try {
    const [rows] = await db.execute(
      `SELECT * FROM calculations WHERE user_id = ? ORDER BY created_at DESC`,
      [userId]
    );

    const dates = rows.map((row) => row.created_at.toISOString().split("T")[0]);
    const calories = rows.map((row) => row.recommended);

    res.render("history", {
      data: rows,
      dates,
      calories,
    });
  } catch (error) {
    console.error("Gagal mengambil data riwayat:", error);
    res.status(500).send("Gagal mengambil data riwayat.");
  }
});

// ======= ROUTE PROFILE ==========

// Route GET untuk Profil
router.get("/profile", async (req, res) => {
  if (!req.session.user) return res.redirect("/login");

  const userId = req.session.user.id;

  try {
    const [historyRows] = await db.execute(
      `SELECT * FROM calculations WHERE user_id = ? ORDER BY created_at DESC`,
      [userId]
    );

    // Convert nilai-nilai ke Number supaya .toFixed() gak error di EJS
    const history = historyRows.map(row => ({
      ...row,
      bmr: Number(row.bmr),
      tdee: Number(row.tdee),
      recommended: Number(row.recommended),
    }));

    res.render("profile", {
      user: req.session.user,
      history,
    });
  } catch (err) {
    console.error("Gagal mengambil data riwayat:", err);
    res.status(500).send("Terjadi kesalahan saat memuat profil.");
  }
});

// Route POST untuk Hapus Salah Satu History
router.post("/profile/history/delete/:id", async (req, res) => {
  const userId = req.session.user?.id;
  const calcId = req.params.id;

  try {
    await db.execute(
      `DELETE FROM calculations WHERE id = ? AND user_id = ?`,
      [calcId, userId]
    );

    res.json({ success: true });
  } catch (err) {
    console.error("Gagal menghapus history:", err);
    res.status(500).json({ success: false, message: "Gagal menghapus data." });
  }
});

// Route POST untuk Hapus Akun
router.post("/profile/delete", async (req, res) => {
  const userId = req.session.user?.id;

  try {
    await db.execute(`DELETE FROM users WHERE id = ?`, [userId]);
    req.session.destroy();
    res.redirect("/");
  } catch (err) {
    console.error("Gagal menghapus akun:", err);
    res.status(500).send("Gagal menghapus akun.");
  }
});

// Route GET untuk Form Edit Profil
router.get("/profile/edit", (req, res) => {
  if (!req.session.user) return res.redirect("/login");
  res.render("editProfile", { user: req.session.user });
});

// Route POST untuk Simpan Perubahan Profil
router.post("/profile/edit", async (req, res) => {
  const { name, email, password } = req.body;
  const userId = req.session.user.id;

  try {
    // Query dasar
    let query = `UPDATE users SET name = ?, email = ?`;
    const params = [name, email];

    // Jika ada password baru
    if (password && password.trim() !== "") {
      const hashed = await bcrypt.hash(password, 10);
      query += `, password_hash = ?`;
      params.push(hashed);
    }

    query += ` WHERE id = ?`;
    params.push(userId);

    // Eksekusi
    await db.execute(query, params);

    // Perbarui session
    req.session.user.name = name;
    req.session.user.email = email;

    res.redirect("/profile");
  } catch (err) {
    console.error("Gagal update profil:", err);
    res.status(500).send("Terjadi kesalahan saat mengubah profil.");
  }
});

// ROUT POST Rekomendasi
router.post("/rekomendasi", async (req, res) => {
  try { 
    const { name, gender, weight, height, age, activity, goal } = req.body;

    const bmr = calculateBMR(gender, weight, height, age);
    const tdee = calculateTDEE(bmr, activity);
    const recommended = recommendCalories(tdee, goal);

    const prompt = `
Data pengguna:
- Nama: ${name}
- Jenis kelamin: ${gender}
- Usia: ${age}
- Berat: ${weight} kg
- Tinggi: ${height} cm
- TDEE: ${Math.round(tdee)} kalori
- Tujuan: ${goal}

Berikan:
1. 3 rekomendasi olahraga (ringan hingga sedang) yang cocok untuk kebutuhan kalori ini.
2. 3 contoh makanan sehat untuk memenuhi ${Math.round(recommended)} kalori/hari.

Formatkan sebagai daftar.
`;

    const suggestion = await getGeminiRecommendation(prompt);
    if (!suggestion) {
      return res.status(500).send("Gagal mendapatkan respons dari AI.");
    }

    res.render("hasil", {
      name,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      recommended: Math.round(recommended),
      suggestion,
    });
  } catch (err) {
    console.error("Error saat memproses rekomendasi:", err);
    res.status(500).send("Terjadi kesalahan saat memproses rekomendasi.");
  }
});

module.exports = router;