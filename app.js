const express = require("express");
const path = require("path");
const bodyParser = require("body-parser");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 3000;

const session = require("express-session");

// Middleware
app.use(express.static(path.join(__dirname, "public")));
app.use(bodyParser.urlencoded({ extended: false }));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(session({
  secret: "dietifysecretkey",
  resave: false,
  saveUninitialized: true,
}));

// Middleware untuk buat user bisa diakses di semua view
app.use((req, res, next) => {
  res.locals.user = req.session.user || null; 
  res.locals.title = 'Dietify'; 
  next();
});

// Routes
const indexRouter = require("./routes/index");
app.use("/", indexRouter);

const authRouter = require("./routes/auth");
app.use("/", authRouter);

// Server start
app.listen(port, () => {
  console.log(`Dietify app listening at http://localhost:${port}`);
});