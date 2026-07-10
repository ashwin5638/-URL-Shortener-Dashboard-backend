const express = require("express");
const cors = require("cors");

const linkRoutes = require("./routes/linkRoutes");
const { redirectLink } = require("./controllers/linkController");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/links", linkRoutes);

app.get("/api/redirect/:shortCode", redirectLink);

module.exports = app;
