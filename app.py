import hashlib, hmac, os, re, secrets, sqlite3, time
from datetime import datetime, timedelta
from functools import wraps
from flask import Flask, flash, g, redirect, render_template, request, session, url_for
from werkzeug.security import check_password_hash, generate_password_hash

BASE = os.path.dirname(os.path.abspath(__file__))
UPLOADS = os.path.join(BASE, "static", "uploads")
os.makedirs(UPLOADS, exist_ok=True)

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "dev-only-change-me")
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024  # 5 MB uploads
app.permanent_session_lifetime = timedelta(days=30)  # used by "Remember me"
DB = os.path.join(BASE, "campus.db")
ALLOWED_DOMAINS = {"superior.edu.pk"}  # add more universities here
DEMO_MODE = True  # True: the email code appears on screen (demo inbox) instead of being emailed
DEPARTMENTS = ["BS Computer Science", "BS Software Engineering", "BS Artificial Intelligence", "BS Data Science",
               "BBA", "BS Psychology", "BS Media Sciences", "Other"]
FMT = "%Y-%m-%d %H:%M"

# ---------------- DATABASE ----------------
SCHEMA = """
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT, roll_no TEXT, email TEXT UNIQUE,
  username TEXT UNIQUE, password_hash TEXT, email_verified INTEGER DEFAULT 0, card_verified INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY, user_id INTEGER, body TEXT, created_at TEXT);
"""

def db():
    if "db" not in g:
        g.db = sqlite3.connect(DB)
        g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def close_db(_):
    d = g.pop("db", None)
    if d:
        d.close()

def init_db():
    con = sqlite3.connect(DB)
    con.executescript(SCHEMA)
    for table, col, ddl in [("users", "department", "TEXT DEFAULT ''"), ("users", "bio", "TEXT DEFAULT ''"),
                            ("posts", "image", "TEXT DEFAULT ''")]:  # keeps older campus.db files working
        if col not in [r[1] for r in con.execute(f"PRAGMA table_info({table})")]:
            con.execute(f"ALTER TABLE {table} ADD COLUMN {col} {ddl}")
    con.commit()
    con.close()

init_db()

# ---------------- SAMPLE DATA (replace with database queries later) ----------------
SAMPLE_POSTS = [
    dict(name="Mehak Javed", dept="BS Computer Science", av=2, time="2h ago", art="a7", likes=842, comments=48,
         text="Had the best time at the campus fest! 💜"),
    dict(name="Ayesha Khan", dept="BS Computer Science", av=0, time="2h ago", art="a1", likes=48, comments=9,
         text="Our Algorithms study group just wrapped a 3-hour session in the library and everyone finally understands dynamic programming. Same time next week, bring snacks!"),
    dict(name="Hamza Ali", dept="BBA", av=1, time="4h ago", art=None, likes=112, comments=21,
         text="Selected for the inter-university debate round next month. Thank you to everyone who stayed back for practice after class."),
    dict(name="Sana Malik", dept="BS Software Engineering", av=2, time="6h ago", art="a4", likes=87, comments=14,
         text="Golden hour on the cricket ground after our friendly match. Final score: 5 runs, one very dramatic catch."),
    dict(name="Student Affairs Office", dept="Administration", av=3, time="9h ago", art=None, likes=36, comments=4,
         text="Reminder: society registrations for the new semester close on Friday. Visit the Student Affairs desk and bring your student card."),
    dict(name="Bilal Ahmed", dept="BS Artificial Intelligence", av=1, time="1d ago", art="a3", likes=203, comments=32,
         text="Built my first chatbot over the weekend. It only replies in sarcasm, but it works and I'm proud of it."),
    dict(name="Zainab Raza", dept="BS Psychology", av=0, time="1d ago", art="a5", likes=59, comments=11,
         text="Chai on the cafeteria lawn, anyone? I'll be there until 5 with a book and extra biscuits."),
]
EVENTS = [
    dict(title="Inter-Department Hackathon", cat="Academic", art="a3", in_days=3, time="9:00 AM - 9:00 PM", place="CS Lab 2", org="Computing Society", going=86,
         about="A 12-hour build sprint. Form a team of 3 or 4 and ship something real."),
    dict(title="Research Poster Day", cat="Academic", art="a2", in_days=6, time="11:00 AM - 3:00 PM", place="Main Auditorium", org="Faculty of Sciences", going=54,
         about="Final-year students present their projects. Come for the ideas, stay for the questions."),
    dict(title="Friday Cricket Cup", cat="Sports", art="a5", in_days=2, time="3:30 PM - 6:30 PM", place="Cricket Ground", org="Sports Society", going=132,
         about="Eight departments, one trophy. Bring your team colors and a loud voice."),
    dict(title="Futsal Night", cat="Sports", art="a6", in_days=7, time="7:00 PM - 10:00 PM", place="Indoor Arena", org="Sports Society", going=64,
         about="Five-a-side matches under the lights. Sign up as a team or join a squad on the day."),
    dict(title="Open Mic and Chai", cat="Social", art="a4", in_days=4, time="5:00 PM - 8:00 PM", place="Cafeteria Lawn", org="Student Council", going=97,
         about="Poetry, music, stand-up, or just listening. Chai is on the council."),
    dict(title="Board Games Evening", cat="Social", art="a1", in_days=9, time="6:00 PM - 9:00 PM", place="Student Lounge", org="Student Council", going=41,
         about="Ludo, Uno, chess, and a few games you've never heard of. Come alone, leave with a team."),
    dict(title="Photography Walk", cat="Societies", art="a2", in_days=5, time="4:00 PM - 6:00 PM", place="Campus Gardens", org="Photography Society", going=38,
         about="A golden-hour walk with tips from senior members. Phone cameras welcome."),
    dict(title="Drama Society Auditions", cat="Societies", art="a6", in_days=10, time="2:00 PM - 5:00 PM", place="Theatre Room", org="Drama Society", going=29,
         about="Acting, writing, and backstage roles are all open. No experience needed."),
]
PEOPLE = [("Maryam Tariq", "BS Computer Science", 0), ("Usman Sheikh", "BBA", 1), ("Hira Nadeem", "BS Media Sciences", 2),
          ("Danish Qureshi", "BS Software Engineering", 3), ("Fatima Zahid", "BS Psychology", 0), ("Ali Raza", "BS Artificial Intelligence", 1)]
ACTIVITIES = [("Study groups", "42 active this week"), ("Futsal", "18 teams playing"), ("Photography walks", "Every Thursday"),
              ("Coding nights", "Open to all years"), ("Debate practice", "Mon and Wed"), ("Chai meetups", "Daily at 4 PM")]
SOCIETIES = [("Computing Society", "320 members", "Hackathons, workshops, and project nights.", "a3"),
             ("Debating Society", "140 members", "Weekly practice and inter-university rounds.", "a4"),
             ("Photography Society", "210 members", "Photo walks, edits, and campus exhibitions.", "a2"),
             ("Drama Society", "95 members", "Stage plays, skits, and backstage crews.", "a6"),
             ("Sports Society", "480 members", "Cricket, futsal, badminton, and more.", "a5")]
NOTICES = [("Mid-term schedule is out", "Check the notice board or the portal for your department's dates.", "Examination Office", "Today"),
           ("Library open until midnight", "Extended hours run all week during exam preparation.", "Library", "Yesterday"),
           ("Society registrations close Friday", "Bring your student card to the Student Affairs desk.", "Student Affairs", "2 days ago")]

# ---------------- HELPERS ----------------
def ago(s):
    m = int((datetime.now() - datetime.strptime(s, FMT)).total_seconds() // 60)
    return "just now" if m < 1 else f"{m}m ago" if m < 60 else f"{m // 60}h ago" if m < 1440 else f"{m // 1440}d ago"

@app.template_filter("initials")
def initials(name):
    return "".join(w[0] for w in name.split()[:2]).upper()

@app.before_request
def load_user():
    uid = session.get("uid")
    g.user = db().execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone() if uid else None

def login_required(f):
    @wraps(f)
    def wrapper(*a, **k):
        return f(*a, **k) if g.user else redirect(url_for("welcome"))
    return wrapper

def is_university_email(email):
    if email.count("@") != 1:
        return False
    local, domain = email.split("@")
    return bool(local) and any(domain == d or domain.endswith("." + d) for d in ALLOWED_DOMAINS)

def _h(code):
    return hashlib.sha256(code.encode()).hexdigest()

def issue_code(p):
    code = f"{secrets.randbelow(10**6):06d}"
    p.update(otp_hash=_h(code), otp_exp=time.time() + 600, attempts=0, verified=False)
    session["pending"] = p
    if DEMO_MODE:
        flash(code, "demo")
    print(f"[email code for {p['email']}] {code}")  # swap for real email sending later

def signup_page(step, form=None, pending=None):
    return render_template("signup.html", step=step, form=form or {}, pending=pending, departments=DEPARTMENTS)

def back(msg, form):
    flash(msg, "error")
    return signup_page(1, form)

# ---------------- SIGNUP: info -> email code -> student card (beta) ----------------
@app.get("/signup")
def signup():
    if g.user:
        return redirect(url_for("feed"))
    p = session.get("pending")
    return signup_page((3 if p.get("verified") else 2) if p else 1, pending=p)

@app.post("/signup/start")
def signup_start():
    keys = ("name", "roll_no", "email", "department", "username", "password")
    f = {k: request.form.get(k, "").strip() for k in keys}
    f["email"], f["username"] = f["email"].lower(), f["username"].lower()
    if not all(f.values()):
        return back("Fill in every field to continue.", f)
    if not is_university_email(f["email"]):
        return back("Use your university email, like roll@superior.edu.pk.", f)
    if not re.fullmatch(r"[a-z0-9_]{3,20}", f["username"]):
        return back("Usernames use 3 to 20 letters, numbers, or underscores.", f)
    if len(f["password"]) < 6:
        return back("Passwords need at least 6 characters.", f)
    if db().execute("SELECT 1 FROM users WHERE email=? OR username=?", (f["email"], f["username"])).fetchone():
        return back("That email or username is already registered.", f)
    p = {k: f[k] for k in ("name", "roll_no", "email", "department", "username")}
    p["password_hash"] = generate_password_hash(f["password"])
    issue_code(p)
    return redirect(url_for("signup"))

@app.post("/signup/verify")
def signup_verify():
    p = session.get("pending")
    if not p or p.get("verified"):
        return redirect(url_for("signup"))
    if time.time() > p["otp_exp"]:
        flash("That code expired. Send a new one.", "error")
    elif p["attempts"] >= 5:
        flash("Too many tries. Send a new code.", "error")
    else:
        p["attempts"] += 1
        if hmac.compare_digest(p["otp_hash"], _h(request.form.get("code", "").strip())):
            try:
                cur = db().execute("INSERT INTO users (name, roll_no, email, department, username, password_hash, email_verified) VALUES (?,?,?,?,?,?,1)",
                                   (p["name"], p["roll_no"], p["email"], p["department"], p["username"], p["password_hash"]))
                db().commit()
                p.update(verified=True, uid=cur.lastrowid)
            except sqlite3.IntegrityError:
                session.pop("pending")
                flash("That email or username was just taken. Start again.", "error")
                return redirect(url_for("signup"))
        else:
            flash("Wrong code. Check it and try again.", "error")
        session["pending"] = p
    return redirect(url_for("signup"))

@app.post("/signup/resend")
def signup_resend():
    p = session.get("pending")
    if p and not p.get("verified"):
        issue_code(p)
    return redirect(url_for("signup"))

@app.post("/signup/reset")
def signup_reset():
    session.pop("pending", None)
    return redirect(url_for("signup"))

@app.post("/signup/finish")
def signup_finish():
    p = session.get("pending")
    if not (p and p.get("verified")):
        return redirect(url_for("signup"))
    session.clear()
    session["uid"] = p["uid"]
    return redirect(url_for("feed"))

# ---------------- WELCOME AND LOGIN ----------------
@app.get("/welcome")
def welcome():
    return redirect(url_for("feed")) if g.user else render_template("welcome.html")

@app.route("/login", methods=["GET", "POST"])
def login():
    if g.user:
        return redirect(url_for("feed"))
    if request.method == "POST":
        who = request.form.get("username", "").strip().lower()
        u = db().execute("SELECT * FROM users WHERE username=? OR email=?", (who, who)).fetchone()
        if u and check_password_hash(u["password_hash"], request.form.get("password", "")):
            session.clear()
            session["uid"] = u["id"]
            session.permanent = bool(request.form.get("remember"))
            return redirect(url_for("feed"))
        flash("Wrong username or password.", "error")
    return render_template("login.html")

@app.get("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))

# ---------------- HOME FEED ----------------
@app.get("/")
@login_required
def feed():
    rows = db().execute("""SELECT p.*, u.name, u.department, u.id AS uid FROM posts p
                           JOIN users u ON u.id=p.user_id ORDER BY p.id DESC LIMIT 30""").fetchall()
    mine = [dict(name=r["name"], dept=r["department"] or "Student", av=r["uid"], time=ago(r["created_at"]), text=r["body"],
                 image=url_for("static", filename="uploads/" + r["image"]) if r["image"] else None,
                 art=None, likes=0, comments=0) for r in rows]
    evs = build_events()
    return render_template("feed.html", posts=mine + SAMPLE_POSTS, featured=evs[0], highlights=evs[:3], people=PEOPLE[:3], active="feed")

# ---------------- CREATE POST ----------------
@app.get("/create")
@login_required
def create():
    return render_template("create.html", active="create")

@app.post("/post")
@login_required
def new_post():
    body = request.form.get("body", "").strip()[:500]
    fname = ""
    f = request.files.get("image")
    if f and f.filename:
        ext = f.filename.rsplit(".", 1)[-1].lower()
        if ext in {"png", "jpg", "jpeg", "gif", "webp"}:
            fname = f"{secrets.token_hex(8)}.{ext}"
            f.save(os.path.join(UPLOADS, fname))
    if not body and not fname:
        flash("Write something or add a photo first.", "error")
        return redirect(url_for("create"))
    db().execute("INSERT INTO posts (user_id, body, image, created_at) VALUES (?,?,?,?)",
                 (g.user["id"], body, fname, datetime.now().strftime(FMT)))
    db().commit()
    flash("Posted to your campus.", "ok")
    return redirect(url_for("feed"))

# ---------------- EVENTS ----------------
def build_events():
    out = []
    for i, e in enumerate(EVENTS, 1):
        d = datetime.now() + timedelta(days=e["in_days"])
        out.append({**e, "id": i, "day": d.day, "mon": d.strftime("%b"), "when": f"{d.strftime('%a')} {d.day} {d.strftime('%b')}"})
    return out

@app.get("/events")
@login_required
def events():
    return render_template("events.html", events=build_events(), active="events")

# ---------------- DISCOVER ----------------
@app.get("/discover")
@login_required
def discover():
    return render_template("discover.html", people=PEOPLE, activities=ACTIVITIES, societies=SOCIETIES, notices=NOTICES, active="discover")

# ---------------- PROFILE ----------------
@app.get("/profile")
@login_required
def profile():
    posts = db().execute("SELECT * FROM posts WHERE user_id=? ORDER BY id DESC", (g.user["id"],)).fetchall()
    return render_template("profile.html", posts=posts, departments=DEPARTMENTS, active="profile")

@app.post("/profile/edit")
@login_required
def profile_edit():
    db().execute("UPDATE users SET department=?, bio=? WHERE id=?",
                 (request.form.get("department", "").strip()[:60], request.form.get("bio", "").strip()[:160], g.user["id"]))
    db().commit()
    flash("Profile updated.", "ok")
    return redirect(url_for("profile"))

if __name__ == "__main__":
    app.run(debug=True, port=8000)