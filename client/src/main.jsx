"use strict";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Editor, { DiffEditor } from "@monaco-editor/react";
import "./styles.css";
async function api(url, method = "GET", body) {
  const r = await fetch(`/api/v1${url}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : void 0,
  });
  const data = await r.json().catch(() => ({ error: "Server unreachable." }));
  if (!r.ok) throw Object.assign(new Error(data.error), { status: r.status });
  return data;
}
const language = (p) =>
  ({
    ts: "typescript",
    tsx: "typescript",
    js: "javascript",
    py: "python",
    java: "java",
    json: "json",
    md: "markdown",
    css: "css",
    html: "html",
  })[p.split(".").pop()] ?? "plaintext";
// index.html ke andar CSS aur JS files jod kar preview banata hai
function buildPage(files) {
  const map = Object.fromEntries(files.map((f) => [f.path, f.content]));
  const get = (p) => map[p.replace(/^\.?\//, "")];
  return (map["index.html"] ?? "")
    .replace(/<link[^>]*href=["']([^"']+\.css)["'][^>]*>/g, (tag, p) =>
      get(p) === undefined ? tag : `<style>${get(p)}</style>`,
    )
    .replace(
      /<script[^>]*src=["']([^"']+\.js)["'][^>]*><\/script>/g,
      (tag, p) =>
        get(p) === undefined
          ? tag
          : `<script>addEventListener("DOMContentLoaded",()=>{${get(p)}\n})</script>`,
    );
}
// Browser ke alert ki jagah app ka apna popup
function popup(title, { input, ok = "OK", danger } = {}) {
  return new Promise((done) => {
    const d = document.createElement("dialog");
    d.className = "popup";
    d.innerHTML = `<form method="dialog"><h3></h3>${input ? `<input placeholder="${input}" required autofocus />` : ""}<div><button value="no" formnovalidate>Cancel</button><button value="yes" class="${danger ? "danger" : "primary"}">${ok}</button></div></form>`;
    d.querySelector("h3").textContent = title;
    d.onclose = () => {
      const yes = d.returnValue === "yes";
      const value = d.querySelector("input")?.value.trim();
      d.remove();
      done(input ? (yes ? value : "") : yes);
    };
    document.body.append(d);
    // Enter dabane par Cancel nahi, OK chale
    d.querySelector("input")?.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      d.querySelector("form").requestSubmit(d.querySelector("[value=yes]"));
    });
    d.showModal();
  });
}
function App() {
  const [page, setPage] = useState();
  const [reveal, setReveal] = useState(false);
  const [projects, setProjects] = useState(null);
  const [auth, setAuth] = useState(false),
    [register, setRegister] = useState(false);
  const [project, setProject] = useState(),
    [files, setFiles] = useState([]);
  const [file, setFile] = useState(),
    [code, setCode] = useState("");
  const [task, setTask] = useState("explain"),
    [prompt, setPrompt] = useState("");
  const [reply, setReply] = useState(""),
    [proposal, setProposal] = useState();
  const [note, setNote] = useState(""),
    [busy, setBusy] = useState(false);
  const run = async (fn) => {
    setBusy(true);
    setNote("");
    try {
      await fn();
    } catch (e) {
      if (e.status === 401) setAuth(false);
      setNote(e.message);
    }
    setBusy(false);
  };
  const load = async () => {
    setProjects(await api("/projects"));
    setAuth(true);
  };
  useEffect(() => {
    load().catch((e) => {
      if (e.status !== 401) setNote(e.message);
    });
  }, []);
  const discard = async () =>
    !file ||
    code === file.content ||
    popup("Discard unsaved changes?", { ok: "Discard", danger: true });
  const show = (f) => {
    setFile(f);
    setCode(f?.content ?? "");
    setReply("");
    setProposal(void 0);
    setPage(void 0);
  };
  const open = async (p) =>
    (await discard()) &&
    run(async () => {
      setFiles(await api(`/projects/${p._id}/files`));
      setProject(p);
      show();
    });
  const save = () =>
    run(async () => {
      const saved = await api(`/projects/${project._id}/files`, "PUT", {
        path: file.path,
        content: code,
      });
      setFiles((all) => all.map((f) => (f._id === saved._id ? saved : f)));
      setFile(saved);
      setNote("File saved.");
    });
  if (!auth)
    return (
      <div className="auth-page">
        <section className="intro">
          <b>CodeDock</b>
          <h1>Write, preview and fix your code in one place.</h1>
          <ul>
            <li>Keep your projects and files online</li>
            <li>See HTML, CSS and JS in a live preview</li>
            <li>Ask the assistant to explain or review a file</li>
          </ul>
        </section>
        <form
          className="auth"
          onSubmit={(e) => {
            e.preventDefault();
            const body = Object.fromEntries(new FormData(e.currentTarget));
            run(async () => {
              await api(`/auth/${register ? "register" : "login"}`, "POST", body);
              await load();
            });
          }}
        >
          <div className="tabs">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                type="button"
                className={register === v ? "on" : ""}
                onClick={() => {
                  setRegister(v);
                  setNote("");
                }}
              >
                {v ? "Create account" : "Sign in"}
              </button>
            ))}
          </div>
          <h2>{register ? "Create your account" : "Welcome back"}</h2>
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Password
            <span className="password">
              <input
                name="password"
                type={reveal ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                minLength={8}
                required
              />
              <button type="button" onClick={() => setReveal(!reveal)}>
                {reveal ? "Hide" : "Show"}
              </button>
            </span>
          </label>
          {register && <small>Use at least 8 characters.</small>}
          {note && <p role="alert">{note}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "Please wait\u2026" : register ? "Create account" : "Sign in"}
          </button>
        </form>
      </div>
    );
  return (
    <div className="shell">
      <nav>
        <b>CodeDock</b>
        <button
          onClick={async () => {
            const name = await popup("New project", {
              input: "Project name",
              ok: "Create",
            });
            if (name)
              run(async () => {
                await api("/projects", "POST", { name });
                await load();
              });
          }}
        >
          New project
        </button>
        {projects?.length === 0 && <p>Create a project to start.</p>}
        {projects?.map((p) => (
          <button
            key={p._id}
            className={p._id === project?._id ? "on" : ""}
            onClick={() => open(p)}
          >
            {p.name}
          </button>
        ))}
        {project && (
          <>
            <hr />
            <button
              onClick={async () => {
                const path = await popup("New file", {
                  input: "e.g. index.html",
                  ok: "Create",
                });
                if (path && (await discard()))
                  run(async () => {
                    if (files.some((f2) => f2.path === path))
                      throw new Error("That file already exists.");
                    const f = await api(
                      `/projects/${project._id}/files`,
                      "PUT",
                      { path },
                    );
                    setFiles([...files, f]);
                    show(f);
                  });
              }}
            >
              New file
            </button>
            {files.map((f) => (
              <button
                key={f._id}
                className={f._id === file?._id ? "on" : ""}
                onClick={async () => (await discard()) && show(f)}
              >
                {f.path}
              </button>
            ))}
            <button
              onClick={async () =>
                (await popup(`Delete project ${project.name} and its files?`, {
                  ok: "Delete",
                  danger: true,
                })) &&
                run(async () => {
                  await api(`/projects/${project._id}`, "DELETE");
                  setProject(void 0);
                  setFiles([]);
                  show();
                  await load();
                })
              }
            >
              Delete project
            </button>
          </>
        )}
        <button
          onClick={async () =>
            (await discard()) &&
            run(async () => {
              await api("/auth/logout", "POST");
              location.reload();
            })
          }
        >
          Sign out
        </button>
      </nav>
      <main>
        <header>
          <span>{file?.path ?? "Select or create a file"}</span>
          {file && (
            <>
              <button
                className="primary"
                disabled={busy || code === file.content}
                onClick={save}
              >
                Save
              </button>
              <button
                disabled={busy}
                onClick={async () =>
                  (await popup(`Delete ${file.path}?`, {
                    ok: "Delete",
                    danger: true,
                  })) &&
                  run(async () => {
                    await api(
                      `/projects/${project._id}/files/${file._id}`,
                      "DELETE",
                    );
                    setFiles(files.filter((f) => f._id !== file._id));
                    show();
                  })
                }
              >
                Delete file
              </button>
            </>
          )}
        </header>
        {project && (
          <button
            onClick={() => {
              if (page !== undefined) return setPage(void 0);
              const all = files.map((f) =>
                f._id === file?._id ? { ...f, content: code } : f,
              );
              if (!all.some((f) => f.path === "index.html"))
                return setNote("Preview ke liye index.html file banao.");
              setPage(buildPage(all));
            }}
          >
            {page === undefined ? "Live preview" : "Close preview"}
          </button>
        )}
        {page !== undefined && (
          <iframe
            title="preview"
            sandbox="allow-scripts"
            src="/api/v1/preview"
            onLoad={(e) => e.target.contentWindow.postMessage(page, "*")}
          />
        )}
        {note && <p role="status">{note}</p>}
        {file &&
          page === undefined &&
          (proposal === void 0 ? (
            <Editor
              key={file._id}
              height="70vh"
              language={language(file.path)}
              value={code}
              onChange={(v) => setCode(v ?? "")}
            />
          ) : (
            <>
              <DiffEditor
                height="65vh"
                language={language(file.path)}
                original={code}
                modified={proposal}
                options={{ readOnly: true }}
              />
              <button
                className="primary"
                onClick={() => {
                  setCode(proposal);
                  setProposal(void 0);
                }}
              >
                Apply change
              </button>
              <button onClick={() => setProposal(void 0)}>Reject</button>
            </>
          ))}
      </main>
      <aside>
        <b>Assistant</b>
        <select value={task} onChange={(e) => setTask(e.target.value)}>
          <option value="explain">Explain</option>
          <option value="edit">Change code</option>
          <option value="review">Review</option>
          <option value="debug">Debug</option>
          <option value="plan">Plan</option>
        </select>
        <textarea
          rows={6}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Instructions, error or stack trace"
        />
        <button
          className="primary"
          disabled={!file || busy}
          onClick={() =>
            run(async () => {
              const { text } = await api("/ai", "POST", {
                task,
                prompt,
                path: file.path,
                code,
                context: files
                  .filter((f) => f._id !== file._id)
                  .map((f) => `--- ${f.path} ---\n${f.content}`)
                  .join("\n")
                  .slice(0, 12000),
              });
              if (task === "edit") setProposal(text);
              else setReply(text);
            })
          }
        >
          {busy ? "Working\u2026" : "Run"}
        </button>
        <pre>{reply}</pre>
      </aside>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);