"use strict";
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const config = require("./config");
const userRoutes = require("./routes/userRoutes");
const authRoutes = require("./routes/authRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

const app = express();
app.use(express.json());
app.use(cors());
app.use(bodyParser.json());

app.use("/api", userRoutes.routes);
app.use("/api", authRoutes.routes);
app.use("/api", uploadRoutes.routes);

app.listen(config.port, "0.0.0.0", () =>
  console.log(`App is listening on url http://0.0.0.0:${config.port}`)
);
