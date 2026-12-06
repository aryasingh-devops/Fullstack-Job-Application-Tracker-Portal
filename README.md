# 🏢 Job Application Tracker Portal

It is a small, browser-based workspace for organizing a personal job search. Track applications as they move through a hiring pipeline, keep follow-up tasks in one place, and review simple search analytics.

> **Project scope:** The supplied project outline describes a larger Next.js, NestJS, PostgreSQL, and Redis platform. This workspace currently contains a self-contained web MVP built with HTML, CSS, and vanilla JavaScript. It needs no build step or external services; its data is stored in the browser, not in a server-side database.

---

## 📖 Overview

Orbit brings a job seeker's applications and next steps into one place. The interface includes:

- An overview dashboard with application totals, open tasks, and a stage funnel
- An applications list with search, stage filtering, add/delete actions, and CSV import/export
- A pipeline board for moving applications between stages
- Tasks with due dates, optional application links, and completion tracking
- Analytics for applications by week, response/offer rates, and recurring job-description keywords
- Browser `localStorage` persistence

The demo opens with sample applications and tasks so the screens are populated on first launch.

---

## 📸 Output Screenshots

![alt text](<Screenshot 2026-12-03 235003.png>)
![alt text](<Screenshot 2026-12-03 235049.png>)

---

## 🎥 Demo Video

https://youtu.be/ZbESQovDRJw?si=OFN42qCkOb_z0AAg

---

## 🎯 Problem Statement

Job seekers often manage opportunities across company career pages, job boards, email, and spreadsheets. That makes it easy to lose track of application status, miss a follow-up, or forget what to prepare for an interview. Orbit provides a simple pipeline and reminder list to make those next steps visible.

---

## 💼 Industry Relevance

Application stages, follow-ups, and conversion metrics are common concepts in applicant-tracking systems (ATS) and customer-relationship-management (CRM) tools. A personal tracker uses the same ideas on a smaller scale: candidates can review their pipeline, prioritize follow-ups, and see how applications progress. The MVP's keyword extraction also demonstrates a practical way to surface recurring skills in job descriptions.

---

## ⚙️ Tech Stack

| Area | Technology |
| --- | --- |
| User interface | HTML5 |
| Styling | CSS3, responsive layouts |
| Application logic | Vanilla JavaScript (ES6+) |
| Browser persistence | `localStorage` |
| Local development server | Python's built-in `http.server` |
| Dependencies/build tools | None |

The browser MVP does **not** currently use Flutter, Next.js, NestJS, Prisma, PostgreSQL, Redis/BullMQ, or FastAPI. Those are part of the larger reference architecture, not configured services in this workspace.

---

## 📄 Dataset

There is no downloaded or external dataset. On a clean browser profile, Orbit creates a small illustrative dataset in memory:

- Five sample applications across saved, applied, assessment, and interview stages
- Three sample follow-up tasks with due dates
- Example job-description text used by the keyword summary

These are demo records, not live job postings or actual employment outcomes. User-created entries stay in the current browser profile and origin. They are not uploaded to a server. Clearing the browser's site data removes them.


### CSV import format

CSV files need a header row containing `company` and `roleTitle`. The following columns are optional: `url`, `stage`, `location`, and `source`. Stages are `SAVED`, `APPLIED`, `OA`, `INTERVIEW`, `OFFER`, or `REJECTED`; missing or unrecognized stages default to `SAVED`. CSV export includes those fields plus `createdAt`.

Example:

```csv
company,roleTitle,url,stage,location,source
"Example Co","Product Designer",https://example.com/jobs/123,APPLIED,Remote,Referral
```

---

## 🏛️ Architecture

```mermaid
flowchart LR
    U[User] --> H[index.html]
    H --> C[styles.css]
    H --> A[app.js]
    A <--> S[Browser localStorage]
    F[CSV file] --> A
    A --> E[CSV download]
```

The app is a static client-side page. `index.html` provides the layout and forms, `styles.css` handles presentation and responsive behavior, and `app.js` owns the data model, rendering, interactions, CSV handling, and persistence. The browser's local storage is the only persistence layer.

```text
.
├── apps/
│   └── web/
│       ├── app.js
│       ├── index.html
│       └── styles.css
├── screenshots/
│   └── dashboard.png
└── README.md
```

---

## 👩‍💻 Installation and Setup

### Requirements

- Python 3
- A modern browser with JavaScript and `localStorage` enabled

Node.js, npm, database services, extensions, and package installation are not required.

### Start the local server

From the project root, run:

```powershell
python -m http.server 8000 --directory apps/web
```

Then open [http://localhost:8000](http://localhost:8000). Stop the server with `Ctrl+C`. If port 8000 is already in use, choose another port (for example `8001`) and open that port in your browser.

---

## 📝 Usage

1. **Overview:** Review application totals, your funnel, recent changes, and tasks.
2. **Add an application:** Select **Add application**, enter a role and company, and optionally add its URL and job description.
3. **Manage the pipeline:** Open **Pipeline** and change an application's stage from its card.
4. **Track follow-ups:** Open **Tasks**, create a task with a due date, optionally link it to an application, then check it off when complete.
5. **Find an opportunity:** Use the search field or the stage filter in **Applications**.
6. **Import or export:** Use the CSV controls on the applications page. Import requires a `.csv` file with the headers described above.
7. **Review analytics:** Open **Analytics** for weekly application counts, response/offer rates, and keywords found in saved job descriptions.

Data is scoped to the current browser and local origin. Switching browsers or devices does not sync it.

---

## 🎯 Results

The browser MVP provides a working end-to-end local workflow for entering applications, updating their stages, organizing tasks, and reviewing summary analytics. The initial demo data renders five application records and three tasks.

The main flows were exercised in the browser: adding an application, changing its stage, adding and completing a task, searching, navigating all views, importing a CSV row with quoted commas and optional columns omitted, and restoring persisted data after reload. Static page assets were also checked through the local server. This is manual browser validation; no automated test suite is included.

---

## 🛠️ Learning Outcomes

- Structuring a small single-page application without a frontend framework
- Managing client-side state and persisting it with `localStorage`
- Building responsive dashboard, list, pipeline, and task views
- Handling CSV import/export and validating optional fields
- Deriving simple funnel, weekly activity, and keyword summaries from application data
- Distinguishing a browser prototype from a production full-stack system, including the need for server-side authentication, authorization, validation, durable storage, and backups

---

## 🧩 Current Limitations

- No user accounts, authentication, server API, shared database, or cross-device sync
- No document uploads, contacts, notes, email reminders, calendar/ICS integration, or background jobs
- Keyword extraction is a lightweight in-browser keyword match, not an NLP service
- Local browser storage is not a substitute for protected or backed-up production storage
