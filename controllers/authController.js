const bcrypt = require("bcrypt");
const { createUser, findUserByEmail } = require("../models/User");

// Register user baru
async function register(req, res) {
  const { name, email, password } = req.body;

  try {
    // Cek apakah email sudah terdaftar
    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      return res.send("Email sudah terdaftar.");
    }

    // Hash password
    const hashed = await bcrypt.hash(password, 10);

    // Simpan user baru ke DB
    await createUser(name, email, hashed);

    // Redirect ke login setelah berhasil registrasi
    res.redirect("/login");
  } catch (error) {
    console.error("Error during registration:", error);
    res.status(500).send("Terjadi kesalahan saat registrasi.");
  }
}

// Login user
async function login(req, res) {
  const { email, password } = req.body;

  try {
    // Cari user berdasarkan email
    const user = await findUserByEmail(email);
    if (!user) {
      return res.send("Email tidak ditemukan");
    }

    // Bandingkan password dengan hash yang ada
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.send("Password salah");
    }

    // Simpan data user ke session agar tetap login
    req.session.user = {
      id: user.id,
      name: user.name,
      email: user.email,
    };

    // Redirect langsung ke profil/dashboard user
    res.redirect("/profile");
  } catch (error) {
    console.error("Error during login:", error);
    res.status(500).send("Terjadi kesalahan saat login.");
  }
}

// Logout user
function logout(req, res) {
  req.session.destroy(() => {
    res.redirect("/login");
  });
}

module.exports = { register, login, logout };