/* Guided tour. Two kinds:
   - Full tour: what the hub is, how a problem gets fixed, who sees what, then every page this person has,
     section by section, then the header. Plays on someone's first visit (per account, in this browser).
   - This page: the same steps for the page in view only.
   The Tour button in the header offers both. The tour only moves between pages and opens folds; it never
   presses anything that saves, so it writes nothing. Steps whose section isn't on screen (no data yet,
   or not for this role) are skipped. */
(function () {
  "use strict";
  const P = window.Portal;
  const DONE_KEY = "ip-tour-done";

  function doneKey() { return DONE_KEY + ":" + (P.S.user.uid || ""); }
  function seen() { try { return localStorage.getItem(doneKey()) === "1"; } catch (e) { return false; } }
  function markSeen() { try { localStorage.setItem(doneKey(), "1"); } catch (e) { /* ignore */ } }

  /* ---------- targets ---------- */
  /* A tab that sits in the "More" menu is pointed at through the menu's summary. */
  function tabTarget(id) {
    return () => {
      const b = document.querySelector('#tabrow button[data-tab="' + id + '"]');
      return b && b.offsetParent ? b : document.querySelector("#more > summary");
    };
  }
  /* A section found by the words its heading starts with (sections here have few ids). */
  function byHead(scope, sel, words) {
    return () => {
      const root = document.querySelector(scope);
      if (!root) return null;
      return Array.from(root.querySelectorAll(sel)).find(e => {
        const h = e.querySelector(".k, h3, legend, .ib-k");
        return h && h.textContent.trim().toLowerCase().startsWith(words.toLowerCase());
      }) || null;
    };
  }
  const CARD = "#issue-list > details.issue";
  function openFirstCard() {
    const d = document.querySelector(CARD);
    if (d && !d.open) { d.open = true; d.dataset.tourOpened = "1"; }
  }

  /* ---------- who is looking ---------- */
  function who() {
    const S = P.S, c = P.calc;
    return {
      role: c.homeRole(),
      admin: !!S.user.isAdmin,
      platform: c.isPlatformTeam(),
      devish: c.canSeeProposals(),
      member: !!S.studyId && c.inStudy(S.studyId)
    };
  }

  /* ---------- the words ---------- */
  const OVERVIEW = [{
    title: "Welcome to the mindLAMP Community Hub",
    text: "A shared place for teams using mindLAMP. Get help during participant calls, see problems other teams have had and what helped, and tell the platform team what matters to your study. This tour goes through each page you use, one part at a time. You can skip a page or stop whenever you like, and replay it later from the Tour button."
  }, {
    title: "How a problem gets fixed",
    list: [
      "Your team troubleshoots a participant's problem here, and reports the ones that keep coming up.",
      "Before each dev meeting, held every two weeks, the platform team sorts what's new. At the meeting, developers and the platform team decide what to work on. Small, safe fixes are made right away.",
      "Larger changes are built and tested, sometimes with study teams trying them first, then reviewed and released.",
      "When a problem's status changes, everyone who troubleshot it, reported it or marked it as affecting their study sees the change on their Home page."
    ]
  }, {
    title: "Who sees what",
    list: [
      "Everyone signed in sees the known problems, what helps with each, and counts like \"seen by 4 teams\", but not which teams, unless a team chooses to show its name.",
      "Your study's troubleshooting runs, full reports, setup and goals are seen only by your study's members and the platform team.",
      "Nothing in the hub should identify a participant. Names, IDs, contact details and dates of birth stay in your own study records."
    ]
  }, {
    target: "nav.tabs", title: "Your tabs",
    text: "Each tab is one part of the hub, and which ones you see depends on your role. Pages you're less likely to need sit under More."
  }];

  const HOME_INTRO = "Your starting point each time you sign in. What it shows depends on your role in the study you have selected.";
  const HOME_ACTIONS = {
    rc: "Your two main tasks: troubleshoot a participant's problem, or tell the platform team how a problem has affected your study.",
    analyst: "Your two main tasks: troubleshoot missing data, starting from what's missing, or report a data problem to the platform team.",
    lead: "Your two main tasks: set up your study, which tailors the troubleshooting guide to it, and check the known problems.",
    "": "Until you're added to a study, you can try the troubleshooting guide for practice (nothing is saved) and read the known problems."
  };

  const STATUS_LIST = () => Object.keys(P.C.STATUS || {}).map(k => P.C.STATUS[k] + ": " + ((P.C.STATUS_HELP || {})[k] || ""));
  const ROLE_LIST = () => (P.C.ROLES || []).map(r => r.name + ": " + r.def);

  /* Each page: an intro on its tab, then its sections. when(w) limits a step to some people;
     optional steps are skipped when their section isn't on screen. */
  const PAGES = {
    home: [
      { title: "Home", text: HOME_INTRO, intro: true },
      { target: "#v-home > .grid2", title: "Main tasks", when: w => w.role in HOME_ACTIONS,
        text: w => HOME_ACTIONS[w.role] },
      { target: "#v-home > .grid2", title: "Main tasks", when: w => !(w.role in HOME_ACTIONS),
        text: w => "A shortcut to the dev meeting page" + (w.admin ? ", and to sorting new problems on the Admin page." : ".") },
      { target: "#v-home > .list:has(.home-open)", optional: true, title: "Waiting for a result",
        text: "Your own troubleshooting runs where a fix still needs checking, for example one the participant will try later. Press Record the result once you know whether it worked. The result you record replaces the original outcome everywhere it's counted." },
      { target: '#v-home > .list:has([data-k^="todo:"])', optional: true, title: "To do for your study",
        text: "What's still missing for your study: its setup, and the ranking of its goals. Both are on the Your study page." },
      { target: () => Array.from(document.querySelectorAll("#v-home > .list")).find(b => /since your last visit/i.test(b.textContent)) || null,
        title: "Since your last visit",
        text: "Status changes on problems you've troubleshot, reported or marked as affecting your study, since you were last here. Open the problem to see what changed and what helps." },
      { target: "#v-home > .list:has(> .home-head)", optional: true, title: "Your study's problems", when: w => w.role !== "lead",
        text: "The known problems your team has troubleshot this week, with how many runs were fixed and whether the platform team has looked at the rest. Report this for your study turns those runs into a report, already filled in from them." },
      { target: "#v-home > .list:has(> .home-head)", optional: true, title: "Problems affecting your study", when: w => w.role === "lead",
        text: "Every problem your study has troubleshot, reported or marked as affecting it, with this week's activity. Report this for your study sends the platform team a report, filled in from your team's runs." },
      { target: "#v-home > .list:has(> .home-head) + .list", optional: true, title: "What happened to what you sent",
        text: "New problems your team sent in the last 30 days, and what the platform team did with each: matched it to a known problem, asked for more detail, or closed it." },
      { target: "#v-home > .grid2 + .list + .list", optional: true, title: "Waiting to be sorted", when: w => !(w.role in HOME_ACTIONS),
        text: w => "A count of new runs and reports from every team that still need sorting." + (w.admin ? " You sort them on the Admin page before each dev meeting." : " Admins sort them before each dev meeting.") }
    ],
    guide: [
      { title: "Troubleshoot", intro: true,
        text: "Use this while helping a participant, during the call or right after. It asks a few questions to narrow down what's going on, then suggests fixes to try, least disruptive first, and tells you what to send the platform team if nothing works." },
      { target: "#v-guide .g-open", optional: true, title: "Waiting for a result",
        text: "Your own runs that still need a result. Press Record the result once you know whether the fix worked." },
      { target: "#v-guide .g-start", title: "Study and phone",
        text: "Check the study, then choose the participant's phone. Steps for the other kind of phone are left out; choose Not sure to see them all. Changing the study here changes it across the hub. If you aren't a member of the study, the run is practice and nothing is saved." },
      { target: "#v-guide .g-pick", title: "The problem",
        text: "Then pick what's wrong. Problems are grouped by what the participant tells you, what you noticed yourself, and study tasks like setting up a new participant, or you can search in your own words. Picking one starts the steps. If nothing fits, choose Something else." },
      { title: "Going through the steps",
        text: w => "Each step is a question to ask or something to check, labelled with its stage: narrowing it down, common causes, suggested fixes, then checking it worked. Under each one is why it matters. Back lets you change an earlier answer, and you can add a short note at any step; leave out names, IDs and anything else that identifies a person." +
          (w.platform ? " You'll also see how each step is known (documented, tested, found in the code, or from practice). Only the platform team sees that." : "") },
      { title: "Suggested fixes",
        text: "When it reaches fixes, they're shown together, least disruptive first, so you can choose. Mark each one you try: worked, didn't work, or not tried yet. Fixes that can delete data the phone hasn't uploaded are kept apart, as a last resort." },
      { title: "How a run ends", list: [
        "Fixed: a fix worked, and the run notes which one.",
        "Fix not confirmed yet: something seemed to help, or a fix will be tried later. Record the result afterwards, from Home or here.",
        "Still not fixed: it lists what to ask before you hang up and what the platform team may need, and sends the run to them.",
        "No known fix yet: it shows the known problem, where it stands, and tips for the meantime.",
        "New problem: for anything the guide doesn't cover. Describe what's on the screen and when it started.",
        "Not an app problem: for things like a participant forgetting or being too busy. These don't count toward any problem."
      ] },
      { title: "What gets saved",
        text: "A run is saved when it reaches an ending: the problem, the phone, your answers and notes, and which fixes you tried. Your study's members and the platform team can see it; other teams see only counts. If you start over partway, what you'd done is saved as ended early. Practice runs are never saved, and runs in a test study don't count toward any totals." }
    ],
    issues: [
      { title: "Known problems", intro: true,
        text: "The shared list of problems teams have reported, what has helped, and what the platform team is doing about each one." },
      { target: "#v-issues .ib-filters", title: "Finding a problem",
        text: "Search in your own words, or narrow the list by area. You can sort by how many teams have seen a problem, how many troubleshooting runs it has had, how many teams marked it as affecting them, or recent activity. Fixed problems are hidden unless you show them." },
      { target: CARD + " > summary", title: "One problem per row", prepare: openFirstCard,
        text: "Each row shows the problem's status, whether anything helps yet, and how many teams have seen it. If your team has had runs on it this month, that shows too. Open a row for the details, as below." },
      { target: byHead(CARD + "[open] .ib-info", ".ib-sec", "What people see"), optional: true, title: "What people see",
        text: "What participants or staff notice when this problem happens, so you can tell whether it's the one you're dealing with." },
      { target: byHead(CARD + "[open] .ib-info", ".ib-sec", "What helps"), optional: true, title: "What helps",
        text: "Everything that has helped, marked by where it comes from: workarounds the platform team has confirmed, steps from the troubleshooting guide (open them straight in Troubleshoot), and suggestions other teams shared, marked Not confirmed yet until the platform team checks them. \"Used by\" counts the teams that used each one, not how often it worked." },
      { target: byHead(CARD + "[open] .ib-info", ".ib-sec", "Status"), optional: true, title: "Status",
        text: "Where the problem stands with the platform team, with any reason for waiting and what's planned. The statuses:", list: STATUS_LIST },
      { target: byHead(CARD + "[open] .ib-info", ".ib-sec", "How much it gets in the way"), optional: true, title: "How much it gets in the way",
        text: "How much the problem disrupts studies, from what teams said in their reports: what it stopped and what it did to the data. Until a team reports it, this is the platform team's first estimate." },
      { target: byHead(CARD + "[open] .ib-info", ".ib-sec", "How common it is"), optional: true, title: "How common it is",
        text: "How many teams have seen it, and how many troubleshooting runs and reports it has had, recently and in all. The team count includes teams that raised it before the hub existed." },
      { target: byHead(CARD + "[open] .ib-info", ".ib-sec", "How we know"), optional: true, title: "How we know", when: w => w.platform,
        text: "Where the platform team's information about this problem comes from. Only the platform team sees this." },
      { target: byHead(CARD + "[open] .ib-info", ".ib-sec", "Why it matters to other teams"), optional: true, title: "Why it matters to other teams",
        text: "The reasons teams gave when they marked this problem as affecting them, with their role and the goal at risk. Never a person's name." },
      { target: CARD + "[open] .ib-form", optional: true, title: "Does this affect your study?",
        text: "If your study has this problem too, press This affects us too, with a reason and the goal at risk if you like. It saves straight away and counts toward how the problem ranks at the dev meeting. Other teams see your role, the goal and your reason, never your name. For a fuller account, use Write a detailed report." }
    ],
    study: [
      { title: "Your study", intro: true,
        text: w => "How your study uses mindLAMP, kept current by the study lead" + ((w.role === "lead" || w.admin) ? ". You can edit it." : ". You can read it; if something's out of date, tell your lead.") },
      { target: '#v-study select[aria-label="Study"]', optional: true, title: "Which study",
        text: "If you're in more than one study, switch between them here. This changes the study across the hub, so save any changes first." },
      { target: "#v-study > div.panel:first-of-type", optional: true, title: "The study",
        text: "The study's name, a link to its project page, and when its setup was last saved." },
      { target: '#v-study > .panel:has(input[name="st-phones"])', optional: true, title: "Study setup",
        text: "Questions about how your study runs. Which parts of mindLAMP you use, and whether some activities open only from their reminder, decide which troubleshooting steps your team sees; the line at the bottom says what's left out. Other answers, like the server and phone types, fill in the report form for you. Skip anything you don't know." },
      { target: "#v-study > .panel:has(legend.sr-only)", optional: true, title: "Who takes part",
        text: "Optional tags for who your participants are. They don't change anything in the hub yet; they're kept for later research on which problems affect which groups." },
      { target: "#v-study > .panel:has(> label.opts)", optional: true, title: "What other teams see",
        text: "Whether other teams see your study's name next to the workarounds you share and your This affects us too answers, or just \"a team\". They never see your runs, report details, setup or goals." },
      { target: "#v-study > .panel:has(.sd-defs)", optional: true, title: "Your study's goals",
        text: "Your study's three most important goals for researchers, and optionally for participants. Problems your study reports rank higher at the dev meeting when they threaten your top researcher goals. Other teams never see your ranking." },
      { target: "#v-study > .panel:has(.sd-defs) + .panel", optional: true, title: "Your study's reports",
        text: "The reports your study has sent, newest first. Open one to see its answers. Only your study and the platform team see them." },
      { target: "#v-study > .panel:has(.sd-defs) + .panel + .panel", optional: true, title: "People in this study",
        text: "Who is in the study and their roles. To add someone or change a role, ask the platform team." }
    ],
    report: [
      { title: "Issues", intro: true,
        text: "Where you tell the platform team how a problem has affected your study, in more detail than marking it on Known problems. Your team's troubleshooting runs fill in much of it." },
      { target: "#v-report .rp-form > .panel", title: "The problem",
        text: "First pick the problem. Ones your team troubleshot this month are listed first; search if you don't see it. If it isn't a known problem, choose Something new and describe it in a few words. Only members of the study can send its reports." },
      { title: "The rest of the report", list: [
        "How many and how long: your team's recent runs on this problem are ticked for you and fill in the number of participants and the dates. Untick any that don't belong.",
        "Impact: what it stopped, what it did to the data, and who had to deal with it. These answers decide how high the problem ranks.",
        "Likely cause and setup: filled in from your study setup where possible, with room for phone and app details.",
        "What helped: anything new you write here is shown to other teams on Known problems, marked Not confirmed yet.",
        "If it might be a security problem, tick the box so only the platform team sees the report."
      ] },
      { title: "After you send it",
        text: "A report on a known problem counts toward its ranking right away. A report of something new goes to the platform team, who match it to a known problem or add it as a new one before the next dev meeting. Either way, status changes show on your Home page." }
    ],
    dev: [
      { title: "Dev meeting", intro: true,
        text: w => w.devish ? "Used before and during the dev meeting, every two weeks, where developers and the platform team decide what to work on."
          : "How the dev meeting ranks problems. What's planned for each one shows on Known problems." },
      { target: "#v-dev > header.pagehead + .panel", optional: true, title: "Before the meeting", when: w => w.devish,
        text: w => "The latest pre-meeting report and the date of the last meeting." + (w.admin ? " You add both on the Admin page." : " Admins add them before each meeting.") },
      { target: byHead("#v-dev", ":scope > .panel", "1."), optional: true, title: "New since the last meeting", when: w => w.devish,
        text: "Everything that came in since the last meeting and still needs sorting: troubleshooting runs that weren't fixed, and reports of new problems. It also counts runs that ended Not an app problem, as input for feature ideas." },
      { target: "#v-dev > .panel:has(.dev-table)", title: "Ranked problems",
        text: w => "Problems ranked by a score, top ten first. The score starts the discussion; it doesn't decide it. Open How this score was computed on any row to see each part." +
          (w.admin ? " You set each problem's status here; Not now always needs a reason, which every team sees." : w.devish ? " Only admins change statuses." : "") },
      { target: "#dev-formula", optional: true, title: "How the score is worked out",
        text: "Five parts added together: how severe teams said the problem is, how many teams have seen it, how many people marked it as affecting their study (up to 3), reports in the last 30 days (up to 3), and how much it threatens the reporting studies' top goals. Test studies are left out of every number." },
      { target: byHead("#v-dev", ":scope > .panel", "3."), optional: true, title: "Ideas and proposals", when: w => w.devish,
        text: "Ideas for fixes. During the meeting, write each one down in four parts: the idea, the problems it helps, the decision, and who will scope it. That person fills in the full card afterwards, with what it touches, risks, a test plan, size and owner. Other teams see only each problem's status, its planned line and any Not now reason." }
    ],
    admin: [
      { title: "Admin", intro: true, text: "Where admins run the hub: studies, people, sorting what comes in, and feedback." },
      { target: byHead("#v-admin", ":scope > .panel", "1."), title: "Studies",
        text: "Create a study, then edit its name or project link, mark it as a test study (its activity then leaves every count), open its setup, or delete it if nothing has been recorded in it." },
      { target: byHead("#v-admin", ":scope > .panel", "2."), title: "People and roles",
        text: "Everyone with an account. Accounts are created in Supabase first; here you add each person to studies with a role, which decides their tabs and what they can do. A person can have a different role in each study. Role changes save when you press Save role." },
      { target: byHead("#v-admin", ":scope > .panel", "3."), title: "Sort new problems",
        text: "Troubleshooting runs that ended Still not fixed or New problem, and reports of something new. Link each to a known problem, make a new problem from it, or dismiss it. The team sees what you did on their Home page. Dismiss saves straight away." },
      { target: byHead("#v-admin", ":scope > .panel", "4."), title: "Confirm workarounds",
        text: "Suggestions teams wrote under What helped. Other teams already see them, marked Not confirmed yet. Confirm the safe ones, adding a caution if one has a cost, and hide anything that isn't a workaround. Both save straight away." },
      { target: byHead("#v-admin", ":scope > form.panel", "5."), title: "Dev meeting details",
        text: "The date of the last dev meeting, which is where New since the last meeting starts counting, and the link to the latest pre-meeting report." },
      { target: byHead("#v-admin", ":scope > .panel", "6."), title: "Feedback",
        text: "Everything people send with the Feedback button, newest first." }
    ]
  };

  const HEADER = [
    { target: "#me-menu", title: "Your study and role",
      text: "Which study you're working in and your role in it. The platform team sets your role, and you can have a different one in each study; switch studies here. You can also add your name, which your study team sees next to what you do. The roles:",
      list: ROLE_LIST },
    { target: "#fb-open", title: "Feedback",
      text: "If anything in the hub is confusing, wrong or missing, tell the platform team here. It works from any page and notes which page you were on." }
  ];

  /* ---------- building a tour ---------- */
  function resolveText(v, w) { return typeof v === "function" ? v(w) : v; }
  function pageSteps(id, w) {
    return (PAGES[id] || []).filter(s => !s.when || s.when(w)).map(s => Object.assign({}, s, {
      page: id, group: P.PAGE_NAME[id] || id, target: s.intro ? tabTarget(id) : s.target,
      title: s.intro ? (P.PAGE_NAME[id] || s.title) : s.title,
      text: resolveText(s.text, w), list: resolveText(s.list, w)
    }));
  }
  function tabsInView() { return Array.from(document.querySelectorAll("nav.tabs button[data-tab]")).map(b => b.dataset.tab); }

  function fullSteps() {
    const w = who();
    const out = OVERVIEW.map(s => Object.assign({ group: "Getting started" }, s));
    tabsInView().forEach(id => out.push(...pageSteps(id, w)));
    HEADER.forEach(s => out.push(Object.assign({ group: "At the top" }, s, { list: resolveText(s.list, w) })));
    out.push({ target: "#tour-open", group: "", title: "That's the tour",
      text: "Replay it whenever you like from the Tour button: the full tour, or just the page you're on." });
    return out;
  }
  function onePageSteps(id) {
    const out = pageSteps(id, who());
    out.push({ target: "#tour-open", group: "", title: "That's this page",
      text: "Use the Tour button again on any other page, or for the full tour." });
    return out;
  }

  /* ---------- drawing ---------- */
  let st = null;  /* { steps, i, dir, mode, from, layer, ring, pop, timer, opened } while open */

  function resolve(target) {
    if (!target) return null;
    let t = null;
    try { t = typeof target === "function" ? target() : document.querySelector(target); } catch (e) { t = null; }
    return t && t.getClientRects().length ? t : null;
  }

  function place() {
    if (!st) return;
    const s = st.steps[st.i];
    const t = resolve(s.target);
    const pop = st.pop, ring = st.ring;
    const W = window.innerWidth, H = window.innerHeight, gap = 12;
    pop.classList.toggle("docked", W < 600 && !!t);
    if (!t) {
      ring.hidden = true;
      st.layer.classList.add("dim");
      pop.classList.add("center");
      pop.style.left = pop.style.top = "";
      return;
    }
    st.layer.classList.remove("dim");
    pop.classList.remove("center");
    const r = t.getBoundingClientRect(), pad = 6;
    ring.hidden = false;
    Object.assign(ring.style, { left: (r.left - pad) + "px", top: (r.top - pad) + "px",
      width: (r.width + pad * 2) + "px", height: (r.height + pad * 2) + "px" });
    if (pop.classList.contains("docked")) { pop.style.left = pop.style.top = ""; return; }
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let top = r.bottom + pad + gap;
    if (top + ph > H - gap) top = r.top - pad - gap - ph;
    /* A tall section: put the box beside it, or over its lower part, rather than off screen. */
    if (top < gap) top = Math.max(gap, Math.min(H - ph - gap, r.top + 40));
    const left = Math.min(Math.max(gap, r.left), W - pw - gap);
    pop.style.left = left + "px";
    pop.style.top = top + "px";
  }

  /* Position within the current page's steps, for the "Known problems, 3 of 9" label. */
  function counter() {
    const s = st.steps[st.i];
    if (!s.group) return "";
    const same = st.steps.map((x, j) => [x, j]).filter(([x]) => x.group === s.group);
    const n = same.findIndex(([, j]) => j === st.i) + 1;
    return same.length > 1 ? s.group + ", " + n + " of " + same.length : s.group;
  }

  function draw() {
    const { el } = P.ui;
    const s = st.steps[st.i], last = st.i === st.steps.length - 1, first = st.i === 0;
    const moving = !!s.page && P.current() !== s.page;
    st.settled = false;
    if (moving) P.go(s.page);
    if (s.prepare) { try { s.prepare(); } catch (e) { /* ignore */ } }
    const title = el("h2", { id: "tour-title", tabindex: "-1", text: s.title });
    const items = s.list && s.list.length ? el("ul", { class: "tour-list" }, s.list.map(t => el("li", { text: t }))) : null;
    const pageStep = st.mode === "full" && s.page && st.steps.some((x, j) => j > st.i && x.page !== s.page);
    st.pop.replaceChildren(...[
      el("div", { class: "tour-top" },
        el("span", { class: "hint", text: counter() }),
        el("span", { class: "tour-links" },
          pageStep ? el("button", { type: "button", class: "linkbtn", text: "Skip this page", onclick: () => skipPage() }) : null,
          el("button", { type: "button", class: "linkbtn", text: first ? "Not now" : "End tour", onclick: () => end() }))),
      title,
      s.text ? el("p", { text: s.text }) : null,
      items,
      el("div", { class: "bar" },
        first ? null : el("button", { type: "button", class: "btn ghost", text: "Back", onclick: () => step(-1) }),
        el("button", { type: "button", class: "btn", text: last ? "Done" : (first && st.mode === "full" ? "Start" : "Next"), onclick: () => (last ? end() : step(1)) }))
    ].filter(Boolean));
    st.pop.dataset.center = s.target ? "" : "1";
    st.pop.dataset.optional = s.optional ? "1" : "";
    /* Let the page draw (and a fold open) before measuring. Optional steps whose section isn't on this
       page are skipped at once, in the direction of travel. */
    const at = st.i;
    setTimeout(() => {
      if (!st || st.i !== at) return;
      const t = resolve(s.target);
      if (s.target && !t && s.optional) {
        let j = st.i;
        const gone = k => { const x = st.steps[k]; return x && x.optional && !x.prepare && x.page === s.page && !resolve(x.target); };
        while (gone(j)) j += st.dir;
        if (j >= 0 && j < st.steps.length && j !== st.i) { st.i = j; draw(); return; }
      }
      if (t) {
        try {
          /* On a phone the box sits at the bottom, so bring the section to the top of the screen. */
          if (window.innerWidth < 600) { t.scrollIntoView({ block: "start" }); window.scrollBy(0, -16); }
          else t.scrollIntoView({ block: "nearest" });
        } catch (e) { /* ignore */ }
      }
      place();
      st.settled = true;
      try { title.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }, moving || s.prepare ? 180 : 30);
  }

  function step(d) {
    if (!st) return;
    st.dir = d < 0 ? -1 : 1;
    st.i = Math.min(Math.max(0, st.i + d), st.steps.length - 1);
    draw();
  }
  function skipPage() {
    const p = st.steps[st.i].page;
    let j = st.i;
    while (j < st.steps.length - 1 && st.steps[j].page === p) j++;
    st.dir = 1; st.i = j; draw();
  }

  let queued = false;
  function onMove() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; place(); }); }

  function onKey(e) {
    if (!st) return;
    if (e.key === "Escape") { e.preventDefault(); end(); return; }
    if (e.key === "ArrowRight" && st.i < st.steps.length - 1) { e.preventDefault(); step(1); return; }
    if (e.key === "ArrowLeft" && st.i > 0) { e.preventDefault(); step(-1); return; }
    if (e.key === "Tab") {
      /* Keep focus inside the tour box. */
      const items = Array.from(st.pop.querySelectorAll("button, [tabindex]"));
      if (!items.length) return;
      const firstEl = items[0], lastEl = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === firstEl || !st.pop.contains(document.activeElement))) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && (document.activeElement === lastEl || !st.pop.contains(document.activeElement))) { e.preventDefault(); firstEl.focus(); }
    }
  }

  function open(steps, mode) {
    const { el } = P.ui;
    document.querySelectorAll("details.menu[open]").forEach(d => { d.open = false; });
    const layer = el("div", { class: "tour-layer" });
    const ring = el("div", { class: "tour-ring", hidden: true });
    const pop = el("div", { class: "tour-pop", role: "dialog", "aria-modal": "true", "aria-labelledby": "tour-title" });
    document.body.append(layer, ring, pop);
    st = { steps, i: 0, dir: 1, mode, from: P.current(), layer, ring, pop };
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    /* Pages redraw when data arrives, so keep the highlight on its section. */
    st.timer = setInterval(place, 500);
    st.watch = new MutationObserver(onMove);
    ["main", "nav.tabs", "header.top"].forEach(sel => { const n = document.querySelector(sel); if (n) st.watch.observe(n, { childList: true, subtree: true }); });
    draw();
  }

  /* The Tour button: this page, or everything. */
  function choose() {
    if (st || !P.S.user.uid) return;
    const id = P.current();
    if (!PAGES[id]) { start("full"); return; }
    open([{ title: "Take a tour", text: "Go through the page you're on, one part at a time, or take the full tour of the hub." }], "choice");
    const { el } = P.ui;
    const bar = st.pop.querySelector(".bar");
    bar.replaceChildren(
      el("button", { type: "button", class: "btn ghost", text: "This page: " + (P.PAGE_NAME[id] || id), onclick: () => { close(); start("page"); } }),
      el("button", { type: "button", class: "btn", text: "Full tour", onclick: () => { close(); start("full"); } }));
  }

  function start(mode) {
    if (st || !P.S.user.uid) return;
    const id = P.current();
    open(mode === "page" && PAGES[id] ? onePageSteps(id) : fullSteps(), mode === "page" ? "page" : "full");
  }

  /* Remove the tour's boxes without going back to the starting page. */
  function close() {
    if (!st) return null;
    const from = st.from;
    clearInterval(st.timer);
    if (st.watch) st.watch.disconnect();
    st.layer.remove(); st.ring.remove(); st.pop.remove();
    st = null;
    document.removeEventListener("keydown", onKey, true);
    window.removeEventListener("resize", onMove);
    window.removeEventListener("scroll", onMove, true);
    document.querySelectorAll("details[data-tour-opened]").forEach(d => { d.open = false; delete d.dataset.tourOpened; });
    return from;
  }

  function end() {
    const from = close();
    markSeen();
    if (from && P.current() !== from) P.go(from);
    const b = document.getElementById("tour-open");
    if (b) { try { b.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }

  P.tour = { start, choose, end, isOpen: () => !!st, settled: () => !!st && !!st.settled };

  P.on("ready", () => {
    const b = document.getElementById("tour-open");
    if (b) b.addEventListener("click", choose);
    /* Automated browsers (the test suites) never get the automatic start. Wait a moment so the
       first page has its data. */
    if (navigator.webdriver || seen()) return;
    setTimeout(() => start("full"), 1500);
  });
})();
