# GATE Forge CS

A browser-local GATE Computer Science study workspace built with React, TypeScript, Vite, Tailwind CSS, Lucide, PDF.js, KaTeX, and IndexedDB.

## Run locally

On Windows, double-click [Start GATE Forge.cmd](Start%20GATE%20Forge.cmd) to open the site and start the local Qwen model. The launcher reuses a running model, including one started by JLPT Kanji Master. Keep the launcher window open while studying. Press `Ctrl+C` in that window to stop the website. The local model stays available to your other study app.

The launcher uses the existing LM Studio Qwen model and Vulkan backend. On a fresh checkout it installs the website dependencies with `npm ci`. If you manage your own model server, start it before launching GATE Forge.

To run the website manually, open a PowerShell terminal in the repository folder.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the Local URL printed by Vite. `npm.cmd run build` type-checks the project and builds the static site into `dist`. Use the same browser and origin for a consistent study library.

The repository includes the app source, bundled lecture guide, question figures, and scripts for rebuilding optional local study data. A fresh clone can build without the adjacent `GATE` and `GATE Forge Study Pack` folders. To use the connected library, place your own copies beside the repository folder. Raw extracts, OCR indexes, and the subject knowledge JSON generated from those folders stay local. If publishing a static build, build from a clean checkout so Vite only copies the bundled public assets.

The adjacent study folder connects automatically in Vite dev and preview. Open **Study Course**, choose a topic, and use **In This Topic** to jump through the lesson. **Rapid Revision Mode** keeps reference rules, tables, traps and solving recipes within reach. **Questions & answers** lets you reveal answers or launch a timed question. **Start Topic PYQ & DPP Drill** includes both formats when the topic has both. Misses and flags enter the existing Mistake Lab.

The priority path has 20 authored mastery chapters, with diagrams, formal rules, derivations, traces, worked question patterns and active recall. The other 37 lessons keep their existing explanations and can display topic-matched sections from the connected notes. **My Local Files & Lectures** provides matched source evidence and more in-app reading. Lecture mapping uses available titles and source metadata. General course playlists remain labeled at course level.

**My Study Library** renders PDFs with PDF.js, including scanned pages, question figures and notation. It also displays the text indexed from Markdown, HTML and three workbooks. All 65 official 2026 CS-1 questions and 56 reviewed questions from the subject notes are graded. The Forge practice workbook contributes 68 additional graded exercises. A supplied answer key is displayed when the source has no worked solution. Older books and other papers can be read in the library. Their inconsistent text layers, diagrams and keys require review before their questions can be graded.

**Lecture Theater** plays embeddable YouTube video and playlist IDs inside Forge. Playback depends on provider availability and the uploader’s embedding settings. File and webpage redirects have been removed from the study UI.

Open **PDF lecture study guide** in Lecture Theater to search the PDF references and playlist titles, read Forge notes, and jump to indexed chapter timestamps. The guide identifies original Forge notes and YouTube metadata. It records inaccessible destinations and caption availability. Refresh its public data with `python scripts/review_pdf_lectures.py` and `python scripts/build_lecture_guide.py`. The optional `--members` flag checks playlist watch pages and caches metadata locally.

### Refresh the local extraction

Run these commands after changing the collection, then restart the server. Generated indexes live in the ignored .workspace-index directory.

```powershell
node scripts/index-study-pdfs.mjs
node scripts/ocr-study-pages.mjs
python scripts/index-study-sequences.py
python scripts/index-workbook-text.py
```

To refresh the full PDF OCR corpus and the subject knowledge base, use Python with PyMuPDF and Windows English OCR.

```powershell
python scripts/audit_and_extract.py
python scripts/ocr_all_pdfs.py
python scripts/build_knowledge_base.py
npm.cmd run build
```

The full OCR run keeps per-document checkpoints in `.workspace-index/full-ocr/checkpoints/`. Rerunning it resumes incomplete documents and reuses completed pages for unchanged files. The manifest and page records stay local in `.workspace-index/full-ocr/`. The website imports only selected study sources with source-page attribution. OCR questions are available for review, while timed grading uses the verified bank. Use **Recovered source pages** in Full Mastery Mode or **OCR questions only** in a question bank to find the new material.

## Research and folder audit

Research checked on 9 December 2026. The file inventory covers six study directories under `D:\GATE\GATE`. The inventory table records all files in those six directories, including four candidate records in GATE 2027. The connected study catalog excludes those records. Counts are a filesystem inventory. Content findings come from representative files and sampled pages.

| Directory | Files | Size | What is there |
| --- | ---: | ---: | --- |
| Gate 2025 | 2 | 46.8 MiB | Two large, multi-topic previous-question volumes. The sampled first volume was 449 pages. |
| Gate 2026 | 3 | 43.7 MiB | Three filtered previous-question volumes. The sampled first volume was 375 pages. |
| GATE 2027 | 4 | 0.9 MiB | Two PDFs and two JPGs. |
| GATE Full resource | 48 | 1,303.5 MiB | 40 PDFs, four text files, two spreadsheets, one ZIP, and one TOC lecture video of approximately 1,138 MiB. Filenames cluster around TOC, DBMS, and verbal aptitude. |
| GATE_CS | 41 | 0.7 MiB | 25 Markdown files and 16 HTML files for subject notes, test design, course planning, and revision. |
| Notes | 1 | 3.0 MiB | A computer architecture reference book. |

The six folders total **99 files and about 1.37 GiB**. The inventory alone does not establish question coverage. The source library includes full books, near-duplicate notes in Markdown and HTML, lecture pointers, and practice sheets with different layouts. The workspace library links ZIPs, spreadsheets, and HTML originals directly. The manual importer supports PDFs, text notes and structured JSON or CSV question banks. Workbook indexing runs on the connected study collection.

### Local evidence and how it affects the app

- **Structured notes are the strongest source for topic recaps.** Subject Markdown explicitly covers multi-level paging and TLB effective access time, concurrency and blind writes, and C pointer arithmetic. The root Day 01 dossier also includes propositional logic, linear algebra, and a C pointer lab. [OS notes](../GATE/GATE_CS/04_Study_Material/Subject_09_Operating_Systems.md) · [Databases notes](../GATE/GATE_CS/04_Study_Material/Subject_10_Databases.md) · [Programming notes](../GATE/GATE_CS/04_Study_Material/Subject_05_Programming_and_Data_Structures.md)
- **A PDF’s title can overstate its interactive value.** The one-page SQL summary PDF extracts as a lecture and playlist index. Three sampled pages from the 32-page TOC CPQ PDF produced no embedded text. Sampled pages from the two multi-hundred-page volumes contained mixed layout order, question labels, and embedded web metadata. The app preserves such files as reading resources and produces drills only when it can map options and extract a compatible answer. 
- **The existing error log already distinguishes specific misconceptions.** Examples include complementing a DFA, IPv4 fragment offset calculation, and a multi-level TLB access-time calculation. Forge records the question, topic, reason, elapsed time, and recovery state when a drill is submitted. [Local error log](../GATE/GATE_CS/06_Tests/04_Weak_Area_and_Black_Book_Error_Log.md)
- **The local 17-page syllabus is a more detailed academic outline.** IIT Madras’s two-page 2027 CS syllabus and separate General Aptitude syllabus govern the exam tree. The app keeps requested fundamentals such as IPv4 support protocols as related study detail. Fixed marks badges are limited to the exam allocations for General Aptitude and Engineering Mathematics. [CS syllabus](https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf) · [General Aptitude syllabus](https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/GA_GATE2027_Syllabus.pdf) · [2027 paper pattern](https://gate2027.iitm.ac.in/question_paper_pattern)
- **Large files and mixed folder contents need different treatment.** Chromium folder handles avoid copying the 1.11 GiB lecture into browser storage. The file-input fallback retains files over 128 MiB for the current session and persists the mapping separately. The scanner skips common candidate-record filenames, hidden workspace folders, and unsupported file types. Local extracts stay in the browser. [Directory picker API](https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker) · [Browser storage quotas](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)

### Online sources and decisions

| Source | Use in Forge |
| --- | --- |
| [IIT Guwahati GATE 2026 pattern](https://gate2026.iitg.ac.in/question-paper-pattern.html) and [master papers and keys](https://gate2026.iitg.ac.in/QPs-answer-keys.html) | Grade a wrong MCQ at minus one-third of its value, use exact-set grading for MSQ, and accept NAT inputs inside the key’s inclusive range. The master paper and corresponding key resolve paper and option-order differences. |
| [Official paper archive](https://gate2026.iitg.ac.in/download.html) | Authoritative paper discovery across 2007–2025. The app supports PYQ year filters for 2010–2026. |
| [GATE Overflow](https://gateoverflow.in/previous-years) and [GeeksforGeeks GATE CS notes](https://www.geeksforgeeks.org/gate/gate-cs-notes-gq/) | Topic discovery, community explanations, and source links for selected adaptations. The starter archive covers [2021 C recursion](https://db.gateoverflow.in/357488/gate-cse-2021-set-2-question-49), [2022 LRU](https://www.geeksforgeeks.org/questions/1-202/), and [2024 conflict serializability](https://db.gateoverflow.in/422806/gate-cse-2024-set-1-question-36). |
| [NPTEL operating systems](https://nptel.ac.in/courses/106106144), [DBMS](https://nptel.ac.in/courses/106105175), and [programming and data structures](https://nptel.ac.in/courses/106106127) | Credited lecture paths for address translation, transaction control, C pointers, recursion, and heaps. |
| [PW GATE CS course structure](https://www.pw.live/gate/cs) | The course organization informed the subject and topic navigation and the pairing of notes with DPPs and PYQs. Forge uses its own visual interface and places timed practice beside the summary. |
| [Dunlosky et al., 2013](https://journals.sagepub.com/stoken/rbtfl/Z10jaVH/60XQM/full) and [retrieval practice review](https://doi.org/10.1146/annurev-psych-010419-051019) | Practice testing and distributed practice informed the timed drill and the return of missed items after a delay. Forge uses an immediate first review, then a three-day interval after the first successful re-test. A miss during a re-test resets the streak and schedules a next-day review. |

### Import contract and current coverage

- **Structured banks.** JSON accepts an array or a `questions` array. CSV requires headers and uses `|` between choices. Fields include `topic` (ID from `src/syllabus.ts`), `title`, `stem`, `type`, `marks`, `difficulty`, `choices`, `answer`, `format`, `year`, and `solution`. Provide option letters or zero-based indexes for MCQ/MSQ. For NAT, use a number or a range. An explicit topic in the question takes priority.
- **Text and PDF.** The importer reads all available PDF text and parses numbered questions with options and inline answer keys. Scanned pages use the inline image reader. The 2026 master paper uses its separately matched master key.
- **Video.** Paste a YouTube video or playlist URL into a topic to add it to the theater. Local recordings play in the library when the browser supports their codec.
- **Summaries.** The three starter summaries are authored. Imported notes use the on-device Summarizer where the browser can provide a model, with labeled extractive highlights as fallback. [Chrome Summarizer API](https://developer.chrome.com/docs/modern-web-guidance/guides/built-in-ai/summarizer)
- **Coverage.** The starter library includes 57 topics across 11 sections, 12 original DPP questions, and 3 sourced PYQ adaptations. The connected workspace adds 56 questions from the local notes and all 65 questions from the 2026 CS-1 master paper. The older local PYQ books are available as searchable PDFs, with official archives linked for other years. Study data is stored per browser and origin.






## Local doubt tutor

Use the **Local AI tutor** dock or choose **Ask about this question** on a practice or review card. It searches the connected study notes, subject knowledge base and verified question bank, along with notes and questions imported into this browser. Answers list the retrieved passages under **Study sources**. Open **History** in the dock to resume a conversation. Conversations are stored in this browser, and requests stay on this computer.

The Vite development and preview servers connect to the local OpenAI-compatible API at `http://127.0.0.1:1234/v1`. If the local model server has stopped, start LM Studio's local server or run `pwsh -File scripts/start_local_tutor.ps1` to start the installed Qwen model and Vulkan backend. When using a different loopback API or model, set `FORGE_LOCAL_MODEL_URL` or `FORGE_LOCAL_MODEL_ID` before starting Vite. `FORGE_LOCAL_MODEL_KEY` is optional for a local server that requires authentication.
