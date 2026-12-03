const express = require("express");
const router = express.Router();
const { register, login, logout } = require("../controllers/authController");
const db = require("../config/db");

// Fungsi helper untuk ambil riwayat user (bisa dipindahkan ke utils/db jika ingin lebih modular)
async function getUserHistory(userId) {
  const [rows] = await db.execute(
    `SELECT * FROM calculations WHERE user_id = ? ORDER BY created_at DESC`,
    [userId]
  );
  return rows;
}

// Halaman Login
router.get("/login", (req, res) => res.render("login"));

// POST Login menggunakan controller
router.post("/login", async (req, res, next) => {
  try {
    await login(req, res, () => {
      const redirectTo = req.session.redirectAfterLogin || "/profile";
      delete req.session.redirectAfterLogin;
      res.redirect(redirectTo);
    });
  } catch (error) {
    console.error("Gagal login:", error);
    res.status(500).send("Login gagal.");
  }
});

// Halaman Register
router.get("/register", (req, res) => res.render("register"));
router.post("/register", register);

// Halaman Profil
router.get("/profile", async (req, res) => {
  if (!req.session.user) return res.redirect("/login");

  try {
    const rawHistory = await getUserHistory(req.session.user.id);
    const history = rawHistory.map(row => ({
      ...row,
      bmr: Number(row.bmr),
      tdee: Number(row.tdee),
      recommended: Number(row.recommended),
    }));

    res.render("profile", { user: req.session.user, history });
  } catch (error) {
    console.error("Gagal mengambil riwayat:", error);
    res.status(500).send("Terjadi kesalahan saat memuat profil.");
  }
});

// Logout
router.get("/logout", logout);

module.exports = router;