import { FormEvent, useState, useEffect, useCallback } from "react";
import { ArrowLeft, Plus, ImagePlus } from "lucide-react";
import { supabase } from "../lib/supabase";
import { Row, Data, types, settings, loadData, defaults } from "../content";
const sections: Record<string, string> = {
  subprojects: "Projects",
  researches: "Research",
  work_experience: "Experience",
  projects: "Project categories",
  desmen_projects: "Client work",
  gallery_categories: "Photo albums",
  gallery_items: "Gallery stories",
  leadership: "Leadership",
  certifications: "Certifications",
  site_settings: "Profile & CV",
  contact_messages: "Messages",
};
const schema: Record<string, string> = {
  subprojects: "title* project_id* status tools description",
  projects: "title* overview",
  researches:
    "title* status period description hardware_architecture software_integration",
  work_experience: "role* org* period* description*",
  gallery_categories: "name*",
  gallery_items: "title* category* description",
  leadership: "role* org period",
  certifications: "title* issuer issued_date credential_id credential_url",
  desmen_projects:
    "title* portfolio_project_id project_type description our_role technologies",
  site_settings:
    "headline intro* bio* desmen_tagline* education manuscripts pick1 pick2 pick3",
};
const labels: Record<string, string> = {
  pick1: "Featured project 1",
  pick2: "Featured project 2",
  pick3: "Featured project 3",
  headline: "Homepage role and employer (optional)",
  project_id: "Project category",
  portfolio_project_id: "Project category",
  hardware_architecture: "Method and contribution",
  software_integration: "Results and next steps",
  org: "Organization",
  sort_order: "Display order (lowest first)",
  desmen_tagline: "DESMEN introduction",
  category: "Gallery story group",
};
const files = "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm";
const message = (e: unknown) => (e as Error)?.message || "Please try again.";
function checked<T>(r: { error: unknown; data: T }) {
  if (r.error) throw r.error;
  return r.data;
}
async function preview(file: Blob) {
  if (!file.type.startsWith("image/")) return null;
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas"),
      scale = Math.min(1, 800 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas
      .getContext("2d")!
      .drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.82),
    );
    if (!blob || blob.size >= file.size) return null;
    return (await upload(new File([blob], "preview.webp", { type: blob.type })))
      .media_url;
  } finally {
    image.close();
  }
}
async function upload(f: File, pdf = false) {
  if (
    !(pdf ? f.type === "application/pdf" : files.split(",").includes(f.type)) ||
    !f.size
  )
    throw Error(
      "Choose a valid " +
        (pdf ? "PDF" : "JPEG, PNG, WebP, GIF, MP4 or WebM") +
        " file.",
    );
  const bucket = supabase.storage.from("portfolio-media");
  const path = "portfolio/" + crypto.randomUUID() + "." + f.type.split("/")[1];
  checked(await bucket.upload(path, f, { contentType: f.type }));
  return {
    media_url: bucket.getPublicUrl(path).data.publicUrl,
    media_type: f.type.startsWith("video") ? "video" : "image",
  };
}
const heading = (r: Row) => r.title || r.role || r.name;
function Workspace() {
  const [db, put] = useState<Data>(),
    [table, tab] = useState("subprojects"),
    [row, edit] = useState<Row>(),
    [busy, lock] = useState(false),
    [note, say] = useState(""),
    [q, search] = useState("");
  const refresh = useCallback(async () => {
    const { db, failed } = await loadData();
    if (failed.length)
      throw Error(
        "Could not load " + failed.join(", ") + ". Refresh to retry.",
      );
    db.contact_messages =
      checked(
        await supabase
          .from("contact_messages")
          .select("*")
          .order("created_at", { ascending: false }),
      ) || [];
    put(db);
  }, []);
  useEffect(() => {
    refresh().catch((e) => say(message(e)));
  }, [refresh]);
  async function run(fn: () => Promise<void>, success: string) {
    if (busy) return;
    lock(true);
    say("Saving…");
    try {
      await fn();
      say(success);
      try {
        await refresh();
      } catch {
        say(success + " Refresh to see changes.");
      }
    } catch (e) {
      say(message(e));
    } finally {
      lock(false);
    }
  }
  if (!db) return <p>{note || "Loading editor…"}</p>;
  const data = db,
    profile = table === "site_settings",
    inbox = table === "contact_messages";
  const fields = (schema[table] || "")
    .split(" ")
    .concat(profile || inbox ? [] : ["sort_order"]);
  const items = data[table],
    pics = data.entity_media.filter((m) => m.entity_id === row?.id);
  function choose(t: string) {
    tab(t);
    search("");
    say("");
    edit(
      t === "site_settings"
        ? { id: "settings", ...defaults, ...settings(data) }
        : undefined,
    );
    window.scrollTo(0, 0);
  }
  function start(r: Row) {
    say("");
    edit({ ...r });
    window.scrollTo(0, 0);
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!row) return;
    const form = new FormData(e.currentTarget);
    run(
      async () => {
        const values: Record<string, string | number | null> = {};
        for (const field of fields) {
          const k = field.replace("*", ""),
            v = String(form.get(k) ?? "").trim();
          if (field.endsWith("*") && !v)
            throw Error("Fill in the required fields.");
          values[k] =
            k === "sort_order"
              ? Number(v)
              : k === "portfolio_project_id" && !v
                ? null
                : v;
        }
        if (profile) {
          const photo = form.get("photo") as File,
            cv = form.get("cv") as File;
          if (photo.size) {
            const f = await upload(photo);
            values.profile_photo_url =
              (await preview(photo).catch(() => null)) || f.media_url;
            values.profile_media_type = f.media_type;
          }
          if (cv.size)
            values.public_cv_url = (await upload(cv, true)).media_url;
          checked(
            await supabase.from(table).upsert(
              Object.entries(values).map(([key, value]) => ({ key, value })),
              { onConflict: "key" },
            ),
          );
          edit({ ...row, ...values, id: crypto.randomUUID() });
          return;
        }
        const saved = checked(
          await (
            row.id
              ? supabase.from(table).update(values).eq("id", row.id)
              : supabase.from(table).insert(values)
          )
            .select()
            .single(),
        );
        edit(saved);
      },
      profile ? "Profile updated." : "Saved. You can add photos below.",
    );
  }
  function remove(r: Row) {
    if (
      table === "projects" &&
      [...data.subprojects, ...data.desmen_projects].some(
        (x) => (x.project_id || x.portfolio_project_id) === r.id,
      )
    )
      return say("Move linked projects to another category first.");
    if (
      !confirm(
        "Delete " +
          heading(r) +
          "? This removes the entry from your portfolio.",
      )
    )
      return;
    run(async () => {
      checked(
        await supabase
          .from(table)
          .delete()
          .eq("id", r.id)
          .select("id")
          .single(),
      );
      edit(undefined);
      if (types[table])
        checked(
          await supabase
            .from("entity_media")
            .delete()
            .eq("entity_id", r.id)
            .eq("entity_type", types[table]),
        );
    }, "Entry removed.");
  }
  function attach(batch: File[], owner: Row) {
    if (!batch.length) return;
    run(async () => {
      const rows = [];
      for (const f of batch) {
        say("Uploading " + (rows.length + 1) + " of " + batch.length + "…");
        rows.push({
          ...(await upload(f)),
          preview_url: await preview(f).catch(() => null),
          entity_type: types[table],
          entity_id: owner.id,
          sort_order:
            Math.max(0, ...pics.map((p) => p.sort_order)) + rows.length + 1,
          is_cover: !pics.length && !rows.length,
        });
      }
      checked(await supabase.from("entity_media").insert(rows));
    }, "Media added.");
  }
  function updatePic(m: Row, op: string, caption = "") {
    if (op === "remove" && !confirm("Remove this item from the portfolio?"))
      return;
    run(async () => {
      const from = () => supabase.from("entity_media");
      if (op === "remove") {
        if (row && row.image_url === m.media_url) {
          checked(
            await supabase
              .from(table)
              .update({ image_url: null })
              .eq("id", row.id),
          );
          edit({ ...row, image_url: null });
        }
        checked(await from().delete().eq("id", m.id).select("id").single());
      } else if (op === "cover") {
        checked(
          await from()
            .update({ is_cover: true })
            .eq("id", m.id)
            .select("id")
            .single(),
        );
        checked(
          await from()
            .update({ is_cover: false })
            .eq("entity_id", m.entity_id)
            .neq("id", m.id),
        );
      } else
        checked(
          await from().update({ caption }).eq("id", m.id).select("id").single(),
        );
    }, "Media updated.");
  }
  return (
    <fieldset disabled={busy} className="editor">
      <label>
        Manage
        <select value={table} onChange={(e) => choose(e.target.value)}>
          {Object.entries(sections).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      {note && (
        <div className="notice" role="status">
          {note}
        </div>
      )}
      {!row ? (
        <>
          <div className="split">
            <h2>
              {sections[table]} ({items.length})
            </h2>
            {!inbox && (
              <button
                className="btn"
                onClick={() =>
                  start({
                    id: "",
                    sort_order:
                      Math.max(...items.map((r) => r.sort_order), 0) + 1,
                  })
                }
              >
                <Plus size={18} />
                Add new
              </button>
            )}
          </div>
          <input
            placeholder="Search entries"
            aria-label="Search entries"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          {items
            .filter((r) =>
              [heading(r), r.org, r.email, r.message]
                .join(" ")
                .toLowerCase()
                .includes(q.toLowerCase()),
            )
            .map((r) => (
              <article key={r.id} className="credential">
                <div>
                  <b>{heading(r)}</b>
                  <p>
                    {r.org ||
                      data.projects.find(
                        (c) =>
                          c.id === (r.project_id || r.portfolio_project_id),
                      )?.title ||
                      r.period}
                  </p>
                  {inbox && (
                    <>
                      <p>
                        {new Date(r.created_at).toLocaleString()} · {r.email}
                      </p>
                      <p>{r.message}</p>
                      <a
                        className="textlink"
                        href={"mailto:" + encodeURIComponent(r.email)}
                      >
                        Reply by email
                      </a>
                    </>
                  )}
                </div>
                <div className="actions">
                  {inbox ? (
                    <button
                      className="btn line"
                      onClick={() =>
                        run(async () => {
                          checked(
                            await supabase
                              .from(table)
                              .update({ is_read: !r.is_read })
                              .eq("id", r.id)
                              .select("id")
                              .single(),
                          );
                        }, "Message updated.")
                      }
                    >
                      {r.is_read ? "Mark unread" : "Mark read"}
                    </button>
                  ) : (
                    <button className="btn line" onClick={() => start(r)}>
                      Edit & media
                    </button>
                  )}
                  <button className="danger" onClick={() => remove(r)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
        </>
      ) : (
        <>
          {!profile && (
            <button className="textlink" onClick={() => choose(table)}>
              <ArrowLeft />
              Back to list
            </button>
          )}
          <form key={row.id} className="panel" onSubmit={save}>
            {fields.map((field) => {
              const k = field.replace("*", ""),
                attr = {
                  name: k,
                  required: field.endsWith("*"),
                  defaultValue: row[k] ?? "",
                };
              return (
                <label key={k}>
                  {labels[k] || k.replace(/_/g, " ")}
                  {attr.required ? " *" : ""}
                  {k === "status" && table === "researches" ? (
                    <select {...attr} defaultValue={row.status || "Ongoing"}>
                      <option>Ongoing</option>
                      <option>Completed</option>
                    </select>
                  ) : k.startsWith("pick") ? (
                    <select {...attr}>
                      <option value="">Automatic</option>
                      {[...data.subprojects, ...data.desmen_projects].map(
                        (x) => (
                          <option key={x.id} value={x.id}>
                            {x.title}
                          </option>
                        ),
                      )}
                    </select>
                  ) : k === "project_id" || k === "portfolio_project_id" ? (
                    <select {...attr}>
                      <option value="">Select category</option>
                      {data.projects.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  ) : profile ||
                    [
                      "description",
                      "overview",
                      "our_role",
                      "hardware_architecture",
                      "software_integration",
                    ].includes(k) ? (
                    <textarea {...attr} rows={4} />
                  ) : (
                    <input
                      {...attr}
                      type={
                        k === "sort_order"
                          ? "number"
                          : k === "credential_url"
                            ? "url"
                            : "text"
                      }
                    />
                  )}
                </label>
              );
            })}
            {profile && (
              <>
                <label>
                  Replace profile photo or video
                  <input type="file" name="photo" accept={files} />
                </label>
                <label>
                  Replace public CV (PDF)
                  <input type="file" name="cv" accept="application/pdf" />
                </label>
              </>
            )}
            <button className="btn">
              {row.id ? "Save changes" : "Create entry and continue to photos"}
            </button>
          </form>
          {!profile && row.id && (
            <section className="block">
              <h2>Photos and videos</h2>
              <p>
                Originals are kept for full-screen viewing. New photos get
                smaller WebP previews when possible.
              </p>
              {pics.some((m) => !m.preview_url && m.media_type === "image") && (
                <button
                  className="btn line"
                  onClick={() =>
                    run(async () => {
                      for (const m of pics.filter(
                        (x) => !x.preview_url && x.media_type === "image",
                      )) {
                        const r = await fetch(m.media_url);
                        if (!r.ok) throw Error("Image unavailable");
                        const url = await preview(await r.blob());
                        checked(
                          await supabase
                            .from("entity_media")
                            .update({ preview_url: url || m.media_url })
                            .eq("id", m.id)
                            .select("id")
                            .single(),
                        );
                      }
                    }, "Previews updated.")
                  }
                >
                  Optimize existing photos
                </button>
              )}
              <label className="panel">
                <ImagePlus /> Add files (JPEG, PNG, WebP, GIF, MP4 or WebM)
                <input
                  type="file"
                  accept={files}
                  multiple
                  onChange={(e) => {
                    attach(Array.from(e.target.files || []), row);
                    e.target.value = "";
                  }}
                />
              </label>
              {pics.map((m) => (
                <div className="asset" key={m.id}>
                  {m.media_type === "video" ? (
                    <video src={m.media_url} controls />
                  ) : (
                    <img
                      loading="lazy"
                      alt={m.caption || "Photo"}
                      src={m.preview_url || m.media_url}
                    />
                  )}
                  <div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        updatePic(
                          m,
                          "caption",
                          String(
                            new FormData(e.currentTarget).get("caption") || "",
                          ),
                        );
                      }}
                    >
                      <input
                        aria-label="Caption"
                        name="caption"
                        placeholder="Caption"
                        defaultValue={m.caption || ""}
                      />
                      <button className="textlink">Save caption</button>
                    </form>
                    <div className="actions">
                      {m.is_cover ? (
                        <b>Cover</b>
                      ) : (
                        <button
                          className="btn line"
                          onClick={() => updatePic(m, "cover")}
                        >
                          Make cover
                        </button>
                      )}
                      <button
                        className="danger"
                        onClick={() => updatePic(m, "remove")}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </fieldset>
  );
}
export default function AdminView() {
  useEffect(() => {
    document.title = "Admin | Poojitha Dilshan Jayathilaka";
  }, []);
  const [state, set] = useState("checking"),
    [error, say] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    let current = true,
      version = 0;
    const { data } = supabase.auth.onAuthStateChange((_, session) => {
      const n = ++version;
      if (!session) {
        set("login");
        return;
      }
      setTimeout(async () => {
        const r = await supabase
          .from("portfolio_editors")
          .select("user_id")
          .eq("user_id", session.user.id)
          .maybeSingle();
        if (current && version === n)
          set(r.data ? "editor" : r.error ? "error" : "denied");
      }, 0);
    });
    return () => {
      current = false;
      data.subscription.unsubscribe();
    };
  }, []);
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    lock(true);
    say("");
    const data = new FormData(e.currentTarget);
    try {
      checked<unknown>(
        await supabase.auth.signInWithPassword({
          email: String(data.get("email")).trim(),
          password: String(data.get("password")),
        }),
      );
    } catch (e) {
      say(message(e));
    } finally {
      lock(false);
    }
  }
  return (
    <main className="wrap admin">
      <header className="split">
        <a href="#home" className="textlink">
          <ArrowLeft />
          Portfolio
        </a>
        {state !== "login" && state !== "checking" && (
          <button
            onClick={async () => {
              const { error } = await supabase.auth.signOut({ scope: "local" });
              if (error) say(error.message);
            }}
          >
            Sign out
          </button>
        )}
      </header>
      <h1>
        Portfolio admin<span>.</span>
      </h1>
      {state === "checking" ? (
        <p>Checking access…</p>
      ) : state === "login" ? (
        <form className="panel" onSubmit={login}>
          <label>
            Email
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button disabled={busy} className="btn">
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      ) : state === "editor" ? (
        <Workspace />
      ) : (
        <p>
          {state === "error"
            ? "Unable to check editor access. Refresh to retry."
            : "This account has no editor access."}
        </p>
      )}
      <p role="alert">{error}</p>
    </main>
  );
}
