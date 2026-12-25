import { useEffect, useRef, useState, lazy, Suspense, FormEvent } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Menu,
  X,
  ChevronRight,
  ChevronLeft,
  Download,
  MapPin,
  Search,
  Layers,
  Leaf,
  Cpu,
  Box,
  Workflow,
  Code2,
  Home,
  Images,
  Github,
  Linkedin,
  Mail,
  Play,
  MoveUpRight,
} from "lucide-react";
import {
  Row,
  Data,
  loadData,
  media,
  settings,
  safe,
  defaults,
} from "./content";
import { supabase } from "./lib/supabase";
const Admin = lazy(() => import("./components/AdminView"));
const CarGame = lazy(() => import("./components/CarGame"));
const nav: Record<string, string> = {
  home: "Home",
  research: "Research",
  projects: "Projects",
  about: "Experience",
  desmen: "Services",
  gallery: "Gallery",
  contact: "Contact",
};
const email = "pujithajayathilaka2001@gmail.com";
const whatsapp = "https://wa.me/94764541664";
const social = (
  <div className="actions social">
    <a
      aria-label="LinkedIn"
      href="https://www.linkedin.com/in/poojithadilshan2001/"
    >
      <Linkedin />
    </a>
    <a aria-label="GitHub" href="https://github.com/poojithadilshan2001">
      <Github />
    </a>
    <a aria-label="Email" href={"mailto:" + email}>
      <Mail />
    </a>
  </div>
);
function Visual({
  item,
  alt,
  large = false,
}: {
  item: Row;
  alt: string;
  large?: boolean;
}) {
  const [fail, bad] = useState(false);
  if (fail || !safe(item.media_url))
    return <span className="missing">Preview unavailable</span>;
  return item.media_type === "video" ? (
    <video
      src={item.media_url}
      onError={() => bad(true)}
      playsInline
      muted={!large}
      controls={large}
      preload="metadata"
      aria-label={alt}
    />
  ) : (
    <img
      src={item.media_url}
      alt={alt}
      loading={large ? "eager" : "lazy"}
      onError={() => bad(true)}
    />
  );
}
function Album({
  items,
  title,
  mode = "grid",
}: {
  items: Row[];
  title: string;
  mode?: string;
}) {
  const [i, set] = useState<number | null>(null),
    ref = useRef<HTMLDialogElement>(null);
  const move = (n: number) => set(((i || 0) + items.length + n) % items.length);
  if (!items.length) return null;
  return (
    <>
      <div className={"album " + mode}>
        {(mode === "compact" ? items.slice(0, 1) : items).map((m, k) => (
          <button
            className="thumb"
            key={m.id}
            onClick={() => {
              set(k);
              ref.current?.showModal();
            }}
            aria-label={"View " + title + " " + (k + 1)}
          >
            <Visual item={m} alt={m.caption || title} />
            {mode === "compact" ? (
              <span>
                <Images size={16} />
                {items.length}
              </span>
            ) : m.media_type === "video" ? (
              <span>
                <Play size={18} />
              </span>
            ) : null}
          </button>
        ))}
      </div>
      <dialog
        ref={ref}
        aria-label={title}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
        onClose={() => set(null)}
      >
        {i !== null && (
          <div className="viewer">
            <div className="split">
              <b>
                {i + 1} / {items.length}
              </b>
              <button aria-label="Close" onClick={() => ref.current?.close()}>
                <X />
              </button>
            </div>
            <Visual
              key={i}
              item={items[i]}
              alt={items[i].caption || title}
              large
            />
            <div className="split">
              <button
                disabled={items.length === 1}
                aria-label="Previous"
                onClick={() => move(-1)}
              >
                <ChevronLeft />
              </button>
              <span>{items[i].caption || title}</span>
              <button
                disabled={items.length === 1}
                aria-label="Next"
                onClick={() => move(1)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
function Reach() {
  const [msg, set] = useState(""),
    [busy, send] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    const data = Object.fromEntries(
      [...new FormData(f)].map(([key, val]) => [key, String(val).trim()]),
    );
    if (Object.values(data).some((v) => !v))
      return set("Please complete all three fields.");
    send(true);
    set("");
    try {
      const { error } = await supabase.from("contact_messages").insert(data);
      if (error) throw error;
      f.reset();
      set("Thank you. Your message is in my inbox.");
    } catch {
      set("Could not send. Please try again or use my email link.");
    } finally {
      send(false);
    }
  }
  return (
    <div className="duo">
      <div>
        <small>Contact</small>
        <h1>
          Get in touch<span>.</span>
        </h1>
        <p>
          For research collaborations, design work or a prototype, tell me about
          your project and timeline.
        </p>
        <a className="textlink" href={"mailto:" + email}>
          {email}
        </a>
        <br />
        <a className="textlink" href={whatsapp}>
          WhatsApp · +94 76 454 1664 <ArrowUpRight />
        </a>
        {social}
      </div>
      <form className="panel" onSubmit={submit}>
        <label>
          Name
          <input name="name" autoComplete="name" maxLength={100} required />
        </label>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            name="email"
            maxLength={254}
            required
          />
        </label>
        <label>
          Message
          <textarea rows={5} name="message" maxLength={5000} required />
        </label>
        <button className="btn" disabled={busy}>
          {busy ? "Sending…" : "Send message"} <ArrowRight />
        </button>
        <p role="status">{msg}</p>
      </form>
    </div>
  );
}
function Site({ d, path }: { d: Data; path: string }) {
  const [base, id] = path.split("/"),
    page =
      (
        {
          researches: "research",
          experience: "about",
          services: "desmen",
          leadership: "about",
          certifications: "about",
        } as Record<string, string>
      )[base] || base;
  useEffect(() => {
    toggle(false);
    document.title =
      (nav[page] || "Portfolio") + " | Poojitha Dilshan Jayathilaka";
  }, [page]);
  const [open, toggle] = useState(false),
    [game, play] = useState(false),
    [q, query] = useState(""),
    [filter, select] = useState("");
  const s = settings(d),
    cv = safe(s.public_cv_url) || import.meta.env.BASE_URL + "Poojitha-CV.pdf";
  const download = (
    <a className="btn line" href={cv} target="_blank" rel="noreferrer">
      <Download size={17} /> Academic CV
    </a>
  );
  const list = [...d.subprojects, ...d.desmen_projects];
  const cat = (r: Row) =>
    d.projects.find((c) => c.id === (r.project_id || r.portfolio_project_id));
  const detail = (page === "research" ? d.researches : list).find(
    (r) => r.id === id,
  );
  const active = d.projects.find((x) => x.id === filter);
  const search = list.filter(
    (x) =>
      (!filter || cat(x)?.id === filter) &&
      [x.title, x.description, x.tools, x.technologies, cat(x)?.title]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const pinned = [s.pick1, s.pick2, s.pick3]
    .map((k) => list.find((x) => x.id === k))
    .filter(Boolean) as Row[];
  const picks = [
    "Tomato Sorting Machine",
    "Compact Foldable Bicycle",
    "Bucket Conveyor System",
  ]
    .map((title) => list.find((x) => x.title === title))
    .filter(Boolean) as Row[];
  const featured = [...new Set([...pinned, ...picks, ...list])].slice(0, 3);
  const card = (r: Row) => {
    const pics = media(d, r),
      c = cat(r),
      Icon =
        [Leaf, Box, Cpu, Workflow, Code2, Home][
          d.projects.findIndex((x) => x.id === c?.id)
        ] || Layers;
    return (
      <a className="card" key={r.id} href={"#projects/" + r.id}>
        <div className="art">
          {pics.length ? (
            <Visual item={pics[0]} alt={r.title} />
          ) : (
            <div className="diagram">
              <Icon size={72} strokeWidth={1.1} />
            </div>
          )}
          {pics.length > 1 && (
            <span>
              <Images size={16} /> {pics.length}
            </span>
          )}
        </div>
        <small>{c?.title || "DESMEN Solutions"}</small>
        <h3>
          {r.title}
          <MoveUpRight size={21} />
        </h3>
        {r.status && <p>{r.status}</p>}
      </a>
    );
  };
  const studies = (limit?: number) =>
    d.researches.slice(0, limit).map((r, i) => (
      <a key={r.id} className="study" href={"#research/" + r.id}>
        <b className="num">{String(i + 1).padStart(2, "0")}</b>
        <div>
          <small>
            {r.status || "Research"} · {r.period}
          </small>
          <h2>{r.title}</h2>
          <p>{r.description}</p>
        </div>
        {media(d, r).length > 0 && (
          <div className="mini">
            <Visual item={media(d, r)[0]} alt={r.title} />
          </div>
        )}
        <ArrowUpRight />
      </a>
    ));
  const experience = d.work_experience.map((x) => (
    <article className="job" key={x.id}>
      <small>{x.period}</small>
      <div>
        <h3>{x.role}</h3>
        <b>{x.org}</b>
        <p>{x.description}</p>
        <Album items={media(d, x)} title={x.role} />
      </div>
    </article>
  ));
  const contact = (
    <a className="btn" href="#contact">
      Get in touch <ArrowUpRight />
    </a>
  );
  let body;
  if (page === "home")
    body = (
      <>
        <section className="hero">
          <div>
            <small>
              <i /> Mechatronics & agricultural research
            </small>
            <h1>
              Poojitha Dilshan
              <br />
              Jayathilaka<span>.</span>
            </h1>
            <p className="position">
              {s.headline ||
                [d.work_experience[0]?.role, d.work_experience[0]?.org]
                  .filter(Boolean)
                  .join(" · ")}
            </p>
            <p className="intro">{s.intro}</p>
            <div className="actions">
              <a className="btn" href="#research">
                Explore research <ArrowRight />
              </a>
              <a className="btn line" href="#projects">
                View projects <ArrowUpRight />
              </a>
            </div>
          </div>
          <figure>
            <div className="portrait">
              {s.profile_media_type === "video" ? (
                <video
                  src={safe(s.profile_photo_url)}
                  autoPlay
                  loop
                  muted
                  playsInline
                />
              ) : (
                <img
                  fetchPriority="high"
                  alt="Poojitha Dilshan Jayathilaka"
                  src={safe(s.profile_photo_url)}
                />
              )}
            </div>
            <figcaption>
              <MapPin size={16} /> Badulla, Sri Lanka
            </figcaption>
          </figure>
        </section>
        <section className="block">
          <header className="split">
            <h2>Selected projects</h2>
            <a href="#projects" className="textlink">
              All projects <ArrowRight />
            </a>
          </header>
          <div className="cards">{featured.map(card)}</div>
        </section>
        <section className="block">
          <header className="split">
            <h2>Research</h2>
            <a href="#research" className="textlink">
              All studies <ArrowRight />
            </a>
          </header>
          {studies(2)}
        </section>
        <section className="block duo">
          <h2>About me</h2>
          <div>
            <p>{s.bio}</p>
            <div className="actions">
              {download}
              <a className="textlink" href="#about">
                Experience <ArrowRight />
              </a>
            </div>
          </div>
        </section>
      </>
    );
  else if (detail && ["research", "projects", "desmen"].includes(page))
    body = (
      <article key={id} className="story">
        <a className="textlink back" href={"#" + page}>
          <ArrowLeft /> {nav[page]}
        </a>
        <small>
          {[
            cat(detail)?.title,
            detail.status,
            detail.period,
            detail.project_type,
          ]
            .filter(Boolean)
            .join(" · ")}
        </small>
        <h1>{detail.title}</h1>
        <p className="intro">{detail.description}</p>
        {[
          ["Method and contribution", detail.hardware_architecture],
          ["Results and next steps", detail.software_integration],
          ["Contribution", detail.our_role],
          ["Tools and technology", detail.tools || detail.technologies],
        ].map(
          ([t, v]) =>
            v && (
              <div key={t}>
                <h3>{t}</h3>
                <p>{v}</p>
              </div>
            ),
        )}
        <Album items={media(d, detail)} title={detail.title} />
        <div className="actions">
          {contact}
          {download}
        </div>
      </article>
    );
  else if (page === "research")
    body = (
      <>
        <small>Research portfolio</small>
        <h1>
          Research<span>.</span>
        </h1>
        {studies()}
        <section className="block">
          <h2>Manuscripts</h2>
          <p className="prose">{s.manuscripts || defaults.manuscripts}</p>
          <div className="actions">
            {download}
            {contact}
          </div>
        </section>
      </>
    );
  else if (page === "projects")
    body = (
      <>
        <div className="split">
          <h1>
            Projects<span>.</span>
          </h1>
          <label className="find">
            <Search size={18} />
            <input
              aria-label="Search projects"
              placeholder="Search projects or tools"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
          </label>
        </div>
        <div className="actions filters">
          {[{ id: "", title: "All work" }, ...d.projects].map((x) => (
            <button
              key={x.id}
              aria-pressed={filter === x.id}
              onClick={() => select(x.id)}
            >
              {x.title}
            </button>
          ))}
        </div>
        {active && (
          <div>
            <p>{active.overview}</p>
            <Album
              items={media(d, active)}
              title={active.title}
              mode="compact"
            />
          </div>
        )}
        <p role="status">
          {search.length} {search.length === 1 ? "project" : "projects"}
        </p>
        <div className="cards">{search.map(card)}</div>
        {active?.title === "Agricultural Engineering" && (
          <a href="#research" className="textlink">
            See vanilla curing and lotus harvesting research <ArrowRight />
          </a>
        )}
        {!search.length && (
          <button
            className="btn"
            onClick={() => {
              query("");
              select("");
            }}
          >
            Clear filters
          </button>
        )}
      </>
    );
  else if (page === "about")
    body = (
      <>
        <small>Background</small>
        <h1>
          Experience<span>.</span>
        </h1>
        <p className="intro">{s.bio}</p>
        {experience}
        <section className="block">
          <h2>Education</h2>
          <p>{s.education || defaults.education}</p>
          {download}
        </section>
        {["certifications", "leadership"].map((t) => (
          <section key={t} className="block">
            <h2>
              {t === "leadership" ? "Leadership and service" : "Certifications"}
            </h2>
            {d[t].map((r) => (
              <div className="credential" key={r.id}>
                <div>
                  <h3>{r.title || r.role}</h3>
                  <p>
                    {[
                      r.org || r.issuer,
                      r.period || r.issued_date,
                      r.credential_id,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {safe(r.credential_url) && (
                    <a className="textlink" href={safe(r.credential_url)}>
                      Verify <ArrowUpRight />
                    </a>
                  )}
                </div>
                <Album
                  items={media(d, r)}
                  title={r.title || r.role}
                  mode="compact"
                />
              </div>
            ))}
          </section>
        ))}
      </>
    );
  else if (page === "desmen")
    body = (
      <>
        <small>Freelance engineering</small>
        <h1>
          DESMEN Solutions<span>.</span>
        </h1>
        <p className="intro">{s.desmen_tagline}</p>
        <div className="actions">
          {contact}
          <a className="btn line" href={whatsapp}>
            WhatsApp <ArrowUpRight />
          </a>
        </div>
        <section className="block cards">
          {[
            [
              "CAD & fabrication",
              "3D parts, assemblies, manufacturing drawings and motion studies for machines and fixtures.",
            ],
            [
              "Electronics & automation",
              "Sensor selection, controller programming and prototype integration for connected devices.",
            ],
            [
              "Software & IoT",
              "Web applications and dashboards to monitor devices and manage workflows.",
            ],
          ].map(([t, desc]) => (
            <div className="panel" key={t}>
              <h3>{t}</h3>
              <p>{desc}</p>
            </div>
          ))}
        </section>
        <section className="block">
          <h2>Client collaborations</h2>
          {d.desmen_projects.map((r) => (
            <a key={r.id} className="study" href={"#desmen/" + r.id}>
              <div>
                <h3>{r.title}</h3>
                <p>{r.description}</p>
                <b>{r.technologies}</b>
              </div>
              <ArrowUpRight />
            </a>
          ))}
          <a className="textlink" href="#projects">
            Browse all projects <ArrowRight />
          </a>
        </section>
      </>
    );
  else if (page === "gallery")
    body = (
      <>
        <small>Beyond the workshop</small>
        <h1>
          Gallery<span>.</span>
        </h1>
        {d.gallery_categories.map((r) => (
          <section key={r.id}>
            <h2>{r.name}</h2>
            <Album items={media(d, r)} title={r.name} />
          </section>
        ))}
        {d.gallery_items.map((x) => (
          <section key={x.id}>
            <small>{x.category}</small>
            <h3>{x.title}</h3>
            <p>{x.description}</p>
            <Album items={media(d, x)} title={x.title} />
          </section>
        ))}
      </>
    );
  else if (page === "contact") body = <Reach />;
  else
    body = (
      <a className="btn" href="#home">
        Return home
      </a>
    );
  return (
    <>
      <div className="top">
        <div className="wrap split">
          <a href="#home" className="mark" aria-label="Poojitha home">
            PD<span>.</span>
          </a>
          <nav className={open ? "shown" : ""}>
            {Object.entries(nav).map(([k, v]) => (
              <a
                key={k}
                aria-current={page === k ? "page" : undefined}
                href={"#" + k}
                onClick={() => toggle(false)}
              >
                {v}
              </a>
            ))}
          </nav>
          <div className="actions">
            <a className="cv" target="_blank" rel="noreferrer" href={cv}>
              View CV <ArrowUpRight size={16} />
            </a>
            <button
              aria-expanded={open}
              aria-label="Menu"
              className="hamburger"
              onClick={() => toggle(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </div>
      <main className={"wrap " + (page === "home" ? "" : "inner")}>{body}</main>
      <footer>
        <div className="wrap split">
          <div>
            <b>Poojitha Dilshan Jayathilaka</b>
            {social}
          </div>
          <div className="actions">
            <button onClick={() => play(true)}>Play a game</button>
            <a href="#admin">Admin</a>
            <button onClick={() => window.scrollTo(0, 0)}>Back to top ↑</button>
          </div>
        </div>
      </footer>
      {game && (
        <Suspense fallback={null}>
          <CarGame onClose={() => play(false)} />
        </Suspense>
      )}
    </>
  );
}
export default function App() {
  const route = () => location.hash.slice(1).replace(/^\//, "") || "home";
  const [path, set] = useState(route),
    [data, put] = useState<Data>(),
    [failed, error] = useState(false);
  useEffect(() => {
    const change = () => {
      set(route());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const admin = path === "admin";
  useEffect(() => {
    if (admin) return;
    let off = false;
    loadData()
      .then(({ db, failed }) => {
        if (!off) {
          put(db);
          error(!!failed.length);
        }
      })
      .catch(() => {
        if (!off) error(true);
      });
    return () => {
      off = true;
    };
  }, [admin]);
  const wait = <div className="wrap inner">Loading portfolio…</div>;
  if (admin)
    return (
      <Suspense fallback={wait}>
        <Admin />
      </Suspense>
    );
  return (
    <>
      {failed && (
        <p className="wrap" role="alert">
          Some content could not load.{" "}
          <button className="textlink" onClick={() => location.reload()}>
            Retry
          </button>
        </p>
      )}
      {data ? <Site d={data} path={path} /> : !failed && wait}
    </>
  );
}
