import dns from 'node:dns';
dns.setServers(['8.8.8.8','1.1.1.1']);
"use strict";
import mongoose from "mongoose";
import { app } from "./app.js";
const { MONGODB_URI, JWT_SECRET, PORT = "4000" } = process.env;
if (!MONGODB_URI || !JWT_SECRET)
  throw new Error("Set MONGODB_URI and JWT_SECRET.");
await mongoose.connect(MONGODB_URI);
app.listen(Number(PORT), () => console.log(`CodeDock on port ${PORT}`));
