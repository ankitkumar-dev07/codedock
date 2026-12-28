"use strict";
import express from "express";
import cookies from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { User, Project, ProjectFile } from "./models.js";
import { ask } from "./ai.js";
export const app = express();
app.set("trust proxy", 1);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
        fontSrc: ["'self'", "data:", "https://cdn.jsdelivr.net"],
        connectSrc: ["'self'", "https://cdn.jsdelivr.net"],
        workerSrc: ["'self'", "blob:"],
      },
    },
  }),
  express.json({ limit: "1mb" }),
  cookies(),
);
const h = (fn) => (req, res, next) => {
  fn(req, res).catch(next);
};
const fail = (status, message) => Object.assign(new Error(message), { status });
const creds = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(72),
});
const session = (res, id) =>
  res.cookie(
    "token",
    jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" }),
    { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 7 * 864e5 },
  );
const api = express.Router();
api.get("/health", (_req, res) => {
  res.json({ ok: true });
});
// Preview runs in a sandbox: no access to the app, its cookie or storage
api.get("/preview", (_req, res) => {
  res.setHeader(
    "Content-Security-Policy",
    "sandbox allow-scripts; default-src 'unsafe-inline' data: https:",
  );
  res.send(`<!doctype html><script>
addEventListener("message", (e) => {
  if (e.source !== parent) return;
  document.open(); document.write(e.data); document.close();
}, { once: true });
</script>`);
});
const limit = rateLimit({ windowMs: 15 * 6e4, limit: 20 });
api.post(
  "/auth/register",
  limit,
  h(async (req, res) => {
    const { email, password } = creds.parse(req.body);
    if (await User.exists({ email: email.toLowerCase() }))
      throw fail(409, "That email is already registered.");
    const user = await User.create({
      email,
      passwordHash: await bcrypt.hash(password, 12),
    });
    session(res, user.id).status(201).json({ email: user.email });
  }),
);
api.post(
  "/auth/login",
  limit,
  h(async (req, res) => {
    const { email, password } = creds.parse(req.body);
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.passwordHash)))
      throw fail(401, "Wrong email or password.");
    session(res, user.id).json({ email: user.email });
  }),
);
api.post("/auth/logout", (_req, res) => {
  res.clearCookie("token").json({ ok: true });
});
api.use((req, res, next) => {
  try {
    req.uid = jwt.verify(req.cookies.token, process.env.JWT_SECRET).id;
    next();
  } catch {
    res.status(401).json({ error: "Sign in to continue." });
  }
});
const project = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().max(500).default(""),
});
const own = async (req) => {
  const p = await Project.findOne({ _id: req.params.id, owner: req.uid });
  if (!p) throw fail(404, "Project not found.");
  return p;
};
api.get(
  "/projects",
  h(async (req, res) =>
    res.json(await Project.find({ owner: req.uid }).sort("-updatedAt")),
  ),
);
api.post(
  "/projects",
  h(async (req, res) =>
    res
      .status(201)
      .json(
        await Project.create({ ...project.parse(req.body), owner: req.uid }),
      ),
  ),
);
api.delete(
  "/projects/:id",
  h(async (req, res) => {
    const p = await own(req);
    await ProjectFile.deleteMany({ project: p._id });
    await p.deleteOne();
    res.json({ ok: true });
  }),
);
const file = z.object({
  path: z.string().trim().min(1).max(200),
  content: z.string().max(5e5).default(""),
});
api.get(
  "/projects/:id/files",
  h(async (req, res) =>
    res.json(
      await ProjectFile.find({ project: (await own(req))._id }).sort("path"),
    ),
  ),
);
api.put(
  "/projects/:id/files",
  h(async (req, res) => {
    const p = await own(req),
      f = file.parse(req.body);
    res.json(
      await ProjectFile.findOneAndUpdate(
        { project: p._id, path: f.path },
        { content: f.content },
        { upsert: true, new: true },
      ),
    );
  }),
);
api.delete(
  "/projects/:id/files/:fileId",
  h(async (req, res) => {
    await ProjectFile.deleteOne({
      _id: req.params.fileId,
      project: (await own(req))._id,
    });
    res.json({ ok: true });
  }),
);
const aiBody = z.object({
  task: z.enum(["explain", "review", "debug", "plan", "edit"]),
  prompt: z.string().max(1e4),
  path: z.string(),
  code: z.string().max(1e5),
  context: z.string().max(3e4).default(""),
});
api.post(
  "/ai",
  rateLimit({ windowMs: 6e4, limit: 10 }),
  h(async (req, res) => {
    const b = aiBody.parse(req.body);
    res.json({ text: await ask(b.task, b.prompt, b.path, b.code, b.context) });
  }),
);
app.use("/api/v1", api);
const dist = fileURLToPath(new URL("../../client/dist", import.meta.url));
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(`${dist}/index.html`);
  });
}
app.use((err, _req, res, _next) => {
  if (err instanceof z.ZodError)
    return void res
      .status(400)
      .json({
        error: err.issues.map((i) => `${i.path}: ${i.message}`).join("; "),
      });
  if (err.name === "CastError")
    return void res.status(404).json({ error: "Not found." });
  if (!err.status) console.error(err);
  res
    .status(err.status || 500)
    .json({
      error: err.status ? err.message : "Something went wrong on the server.",
    });
});