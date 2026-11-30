<!-- SELFMADE ROADMAP START -->
# Selfmade

**Personal mission-to-day productivity workspace** — a customized, self-hosted fork of [Super Productivity](https://github.com/super-productivity/super-productivity).

- **Intended URL:** https://selfmade.datathecodie.com (planned; not yet deployed)
- **Source:** https://github.com/dattaprasad-r-ekavade/selfmade
- **Audience:** one person only; no team accounts or collaboration system required
- **Platforms:** self-hosted web app first; Android compatibility desirable
- **Current state:** a local Selfmade workspace is under development. The production domain has yet to be deployed.

Open **Selfmade** in the sidebar. See [Plan a day in Selfmade](docs/public/how-to/plan-a-day-in-selfmade.md)
and [Back up and restore Selfmade](docs/public/how-to/back-up-and-restore-selfmade.md).
For a loopback-only container build, use `docker compose -f compose.selfmade.yaml up --build -d`.
The default port is `8088`. Put the container behind an authenticated HTTPS reverse proxy before exposing it.

## Product goal

Connect long-term missions and goals to actionable projects, milestones, individual tasks, and a time-blocked daily calendar. Make it obvious what to do **right now**, **today**, and **tomorrow**. Preserve what actually happened—including completed, skipped, deferred, and waiting actions—and produce an end-of-day review. Track actions owed by other people **without** requiring them to log in.

## Requirements gap / acceptance checklist

The **baseline** column is a planning assessment of upstream functionality, not a claim that customized Selfmade functionality has been tested.

| Requirement | Upstream starting point | Pending for Selfmade / acceptance criteria |
| --- | --- | --- |
| Long-term missions and goals | Projects, tags; no dedicated mission hierarchy confirmed | [ ] Create Mission → Goal → Project → Milestone → Task hierarchy with target dates and progress roll-ups |
| Break down large projects | Tasks and subtasks available | [ ] Add milestone views, next-action identification, and links from tasks back to goals |
| Daily calendar | Daily planning/scheduling exists | [ ] Validate time blocks; make tasks reschedulable on day/week calendar and preserve planned vs actual times |
| Now / Today / Tomorrow | Today's work and focus tracking exist | [ ] Add one dashboard with current action, upcoming blocks, tomorrow, overdue tasks and blocked items |
| End-of-day review | Finish-day/worklog workflow exists | [ ] Review planned vs completed/skipped/deferred, actual time, blockers, wins, notes, and tomorrow's priorities; save historical snapshots |
| Complete or skip task | Completion available | [ ] Add explicit **Skipped** outcome with reason/date, distinct from deferred/cancelled; show in review and analytics |
| Follow-up on actions by self/others | Tasks, notes and labels can approximate this | [ ] Add action owner (Me / external person), Waiting status, follow-up date, response log and Waiting-on list; no external accounts |
| Personal-only access | Local/offline-first upstream app | [ ] Secure web access for one user, session management, backup/export and restore test |
| Web self-hosting | Web build and optional sync infrastructure available | [ ] Build Selfmade image; deploy on HTTPS custom domain; configure persistence, logging and backups |
| Android | Upstream Android app exists | [ ] Test mobile web/PWA; decide if branded Android APK is needed; verify data sync and custom features |
| Selfmade branding | Upstream branding retained | [ ] Update name, icons, title, manifest and app metadata while preserving upstream licensing/attribution |

## Planned workflow and data rules

- **Hierarchy:** Mission → Goal → Project → Milestone → Task. A task may contain subtasks.
- **Execution state:** Planned, In Progress, Completed, Skipped, Deferred, Waiting, Cancelled. Keep *Skipped* and *Deferred* separate from *Completed*.
- **Accountability:** record who must take the **next action** (Me or a named external person) independently from the task's state.
- **History:** never lose the planned schedule, changes, status transitions, skip reasons, or actual time when rescheduling.
- **Reviews:** a dated daily snapshot of planned work, outcomes, pending follow-ups, and priorities for tomorrow.
- **Privacy:** only the owner signs into Selfmade; external people are text contacts/references, not app users.

## Implementation roadmap

### Phase 0 — Baseline and architecture (first)
- [ ] Run the unmodified fork locally; record build commands and baseline screenshots
- [ ] Inspect task/project models, persistence, sync behavior, plugins and migration strategy
- [ ] Validate existing planner, worklogs, Android and PWA behavior before changing them
- [ ] Decide how to preserve compatibility with upstream updates and existing user data
- [ ] Add build/lint/test checks for the fork

### Phase 1 — Selfmade identity + long-term planning
- [ ] App title, branding, PWA metadata and icons
- [ ] Missions/goals/milestones models, UI and progress calculation
- [ ] Link existing projects and tasks to goals; add migration tests

### Phase 2 — Daily command center and calendar
- [ ] Now / Today / Tomorrow / Overdue / Waiting dashboard
- [ ] Daily time-block calendar with planned vs actual execution
- [ ] Focus-mode entry from the current time block

### Phase 3 — Outcomes and external action tracking
- [ ] Completed / Skipped / Deferred / Waiting outcomes and transition history
- [ ] Skip reasons, follow-up dates and named external action owners
- [ ] Waiting-on view and reminders for follow-up

### Phase 4 — End-of-day review and reporting
- [ ] Guided daily shutdown and immutable dated review records
- [ ] Planned vs completed/skipped/deferred summary, time spent and blocker notes
- [ ] Tomorrow rollover decisions, weekly goal progress, and export

### Phase 5 — Secure self-hosting and Android
- [ ] Production build, Docker setup and HTTPS on `selfmade.datathecodie.com`
- [ ] Single-user authentication/access controls and backups with restore test
- [ ] Test across desktop and Android; determine PWA versus customized Android build
- [ ] Validate sync/conflict behavior across devices and document upgrades

## Definition of done for v1

From a single private web dashboard, the owner can (1) capture a mission, (2) break it down into milestones and tasks, (3) time-block tasks on a daily calendar, (4) see the current action and today/tomorrow priorities, (5) record completed, skipped, deferred and waiting outcomes with who owes the next action, (6) finish and revisit a dated EOD review, and (7) use the hosted app securely with a tested backup/restore procedure. Android access must be tested, with native-app packaging tracked separately if required.

The checkboxes track acceptance for v1, including verification of the local workflow.
This project is based on Super Productivity. Keep its license and upstream notices.

---

## Original Super Productivity documentation

The documentation below is preserved from the upstream project and may reference upstream downloads, websites, and services rather than Selfmade.

<!-- SELFMADE ROADMAP END -->

<a href="https://super-productivity.com/"><img alt="Banner" src="docs/screens/banner.png"/></a>

<p align="center">
  <strong>
    A to-do list, time tracker and daily planner for focused personal work. Private, offline-first and open source.
  </strong>
</p>

<p align="center">
  :globe_with_meridians: <a href="https://app.super-productivity.com">Open Web App</a> or :computer: <a href="https://super-productivity.com/download/">Download</a>
</p>

<br/>

<!-- The <a> and <img> elements are intentionally made without space.
     Because of the extra whitespace characters in <a>, makes blue underline lines appear for them.
     Please do not change this formatting, so as not to make them.
-->
<p align="center">
  <a href="https://lbesson.mit-license.org"><img alt="MIT license" src="https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square"/></a>
  &nbsp;
  <a href="https://github.com/super-productivity/super-productivity/discussions"><img alt="GitHub Discussions" src="https://img.shields.io/badge/Community-Discussions-blue?style=flat-square&logo=github"/></a>
  &nbsp;
  <a href="https://github.com/super-productivity/super-productivity/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/super-productivity/super-productivity?style=flat-square"/></a>
</p>

<p align="center">
  Free and open source since 2017 · No account · No tracking · Works offline
</p>

<p align="center">
  <a href="https://www.reddit.com/r/superProductivity/"><img alt="Reddit Community" src="https://img.shields.io/badge/Reddit-%23FF4500.svg?style=for-the-badge&logo=Reddit&logoColor=white" width="85"/></a>
  &nbsp;
  <a href="https://mastodon.social/@superproductivity"><img alt="Super Productivity on Mastodon" src="https://img.shields.io/badge/-MASTODON-%232B90D9?style=for-the-badge&logo=mastodon&logoColor=white" width="105"/></a>
  &nbsp;
  <a href="https://x.com/intent/post?text=Super%20Productivity%20%20https%3A%2F%2Fsuper-productivity.com"><img alt="Tweet" src="https://img.shields.io/badge/TWEET-%23000000.svg?style=for-the-badge&logo=X" width="90"/></a>
</p>

<p align="center">
  <a href="https://youtu.be/_mvMXWLsL-8"><img src="docs/screens/reel.gif" alt="Super Productivity: capture a task, plan it on the schedule, then focus on it"/></a>
</p>

## :bulb: How it works

1. **Capture it.** Type `Call Anna @tomorrow 3pm` and the date is set. Pull in issues assigned to you from Jira, GitHub, GitLab and more.
2. **Plan your day.** Pick today's tasks and see them on the schedule, next to your calendar events.
3. **Focus.** Pick a task and start a Pomodoro, Flowtime or countdown session. Time is tracked on it, and a break reminder tells you when to step away.
4. **Finish the day.** Review what you got done, then log it: export a timesheet or send worklogs to Jira, GitLab, OpenProject or Redmine.

Built for one person's focused work, not team management. Your data stays on your device unless you choose to sync it.

## :computer: Downloads & Install

<p align="center">
  <a href='https://flathub.org/apps/com.super_productivity.SuperProductivity' target="_blank"><img alt='Get it on Flathub' src='https://flathub.org/api/badge?locale=en' height="30"/></a>
  <a href="https://snapcraft.io/superproductivity" target="_blank"><img alt="Get it from the Snap Store" src="https://snapcraft.io/static/images/badges/en/snap-store-black.svg" height="30"/></a>
  <a href='//www.microsoft.com/store/apps/9NHFVG8361TW?cid=storebadge&ocid=badge' target="_blank"><img src='https://developer.microsoft.com/store/badges/images/English_get-it-from-MS.png' alt='Get it from Microsoft Store' height="30"/></a>
  <a href='https://play.google.com/store/apps/details?id=com.superproductivity.superproductivity&amp;referrer=utm_source%3Dgithub%26utm_medium%3Downed%26utm_campaign%3Dreadme' target="_blank"><img src='docs/screens/google-play-badge.svg' alt='Play Store Badge' height="30"/></a>
  <a href='//f-droid.org/en/packages/com.superproductivity.superproductivity' target="_blank"><img src='https://f-droid.org/assets/fdroid-logo-text_S0MUfk_FsnAYL7n2MQye-34IoSNm6QM6xYjDnMqkufo=.svg' alt='F-Droid Badge' height="30"/></a>
  <a href='https://apps.obtainium.imranr.dev/redirect?r=obtainium%3A%2F%2Fadd%2Fhttps%3A%2F%2Fgithub.com%2Fsuper-productivity%2Fsuper-productivity%2Freleases'><img src='https://raw.githubusercontent.com/ImranR98/Obtainium/main/assets/graphics/badge_obtainium.png' alt='Get it on Obtainium' height="30"/></a>
  <a href='//apps.apple.com/app/super-productivity/id1482572463?l=en' target="_blank"><img src='docs/screens/app-store-badge.svg' alt='App Store Badge' height="30"/></a>
</p>

<p align="center">
  <strong>For all current downloads, package links, and platform-specific notes:
    <a href="https://super-productivity.com/docs/how-to/downloads-and-install/" target="_blank">
      see the docs
    </a>
  </strong><br/>
  <a href="https://github.com/super-productivity/super-productivity/releases/latest" target="_blank">
    <img
      src="docs/screens/get-it-on-github.webp"
      alt="Get it on GitHub"
      height="120"
    />
  </a>
</p>

<hr>

<p align="center">
  <a href="https://bank.gov.ua/en/news/all/natsionalniy-bank-vidkriv-rahunok-dlya-gumanitarnoyi-dopomogi-ukrayintsyam-postrajdalim-vid-rosiyskoyi-agresiyi" target="_blank">
    <img
      src="https://upload.wikimedia.org/wikipedia/commons/4/49/Flag_of_Ukraine.svg"
      alt="Ukraine Flag"
      height="120"
    /><br/>
    <strong>Humanitarian Aid for Ukraine</strong><br/>
    Support humanitarian relief via the official National Bank of Ukraine account.
  </a>
</p>

<hr>

## :heavy_check_mark: Features

- **Keep organized and focused!** Plan and categorize your tasks using sub-tasks, projects and tags and color code them as needed.
- **Plan ahead** with the **planner** and see your day laid out on the **schedule** timeline, next to your calendar events.
- Sort tasks visually on **boards**, like the built-in **Kanban** and **Eisenhower Matrix**, or build your own.
- Use **timeboxing** and **track your time**. Create time sheets and work summaries in a breeze to easily export them to your company's time tracking system.
- Helps you to **establish healthy & productive habits**:
  - A **break reminder** reminds you when it's time to step away.
  - The **anti-procrastination feature** helps you gain perspective when you really need to.
  - Need some extra focus? **Focus mode** offers **Pomodoro**, **Flowtime** and **countdown** sessions.
  - **Collect personal metrics** to see, which of your work routines need adjustments.
- Integrate with **Jira**, **Trello**, **GitHub**, **GitLab**, **Gitea**, **OpenProject**, **Linear**, **ClickUp**, **Redmine**, **Nextcloud Deck** and **Azure DevOps**. Auto import tasks assigned to you, plan the details locally, automatically create work logs, and get notified immediately, when something changes.
- Basic **CalDAV** integration.
- Back up and synchronize your data across multiple devices with **SuperSync**, **Dropbox** and **WebDAV** support. SuperSync is our own sync service, end-to-end encrypted with a password only you hold, which you can also [host yourself](https://github.com/super-productivity/super-productivity/tree/master/packages/super-sync-server).
- Attach context information to tasks and projects. Create **notes**, attach **files** or create **project-level bookmarks** for links, files, and even commands.
- Super Productivity **respects your privacy** and **does NOT collect any data**. No account or registration is required. **You decide where you store your data!**
- Extend and restyle the app with **[plugins](https://super-productivity.com/docs/contributing/develop-a-plugin/)** and **[custom themes](https://super-productivity.com/docs/reference/theming/)**.
- Runs on **Linux**, **macOS**, **Windows**, **Android**, **iOS** and in the **browser**.
- It's **free** and **open source** and always will be.

And much more!

## :scales: How it compares

|                                                 | Super Productivity | Todoist | TickTick | Sunsama |
| ----------------------------------------------- | ------------------ | ------- | -------- | ------- |
| Open source                                     | ✅                 | ❌      | ❌       | ❌      |
| No account needed                               | ✅                 | ❌      | ❌       | ❌      |
| Offline-first, data stays on your device        | ✅                 | ❌      | ❌       | ❌      |
| Time tracking on tasks, with timesheet export   | ✅                 | ❌      | ⚠️       | ⚠️      |
| Focus timer and break reminders                 | ✅                 | ❌      | ✅       | ✅      |
| Day planned on a schedule next to your calendar | ✅                 | ⚠️      | ✅       | ✅      |
| Jira, GitHub and GitLab integration             | ✅                 | ❌      | ❌       | ⚠️      |
| Every feature free                              | ✅                 | ❌      | ❌       | ❌      |

`✅` yes · `⚠️` partial, limited or paid plan only · `❌` no. Based on each product's public information, checked November 2026. Spot something outdated? [Open an issue](https://github.com/super-productivity/super-productivity/issues) with a source.

> [!NOTE]
> The web version has some limitations: See the **[Web App vs Desktop comparison](https://super-productivity.com/docs/reference/web-app-vs-desktop/)** for more details.

## :book: Documentation and Guides

<!-- Getting Started -->
<h3>Getting Started</h3>
<ul>
  <li><a href="https://dev.to/johannesjo/getting-started-with-super-productivity-2791">Getting started guide</a> (article)</li>
  <li><a href="https://www.youtube.com/watch?v=VoF2_RSdNXA">Video walkthrough</a> (YouTube)</li>
  <li><a href="https://dev.to/johannesjo/the-prioritising-scheme-how-to-eat-the-frog-with-super-productivity-mlk">Eat the frog prioritizing scheme</a></li>
</ul>
<p><strong>Starting Point in the Docs:</strong><br>
  <a href="https://super-productivity.com/docs/tutorials/first-steps/">First steps</a> •
  <a href="https://super-productivity.com/docs/reference/">Reference</a> •
  <a href="https://super-productivity.com/docs/how-to/">How-To</a>
</p>
<p><strong>Productivity Tips:</strong><br>
  <a href="https://super-productivity.com/docs/reference/keyboard-shortcuts/">Keyboard Shortcuts</a> •
  <a href="https://super-productivity.com/docs/reference/short-syntax/">Short Syntax</a>
</p>
<p><strong>Need Help?</strong><br>
  <a href="https://github.com/super-productivity/super-productivity/discussions">Visit the discussions page</a>
</p>
<p>See the bottom of the README for more information on the documentation.</p>

<!-- Advanced Topics -->
<h3>Advanced Topics</h3>
<p>Here are some other topics covered in the
  <a href="https://super-productivity.com/docs/">documentation</a>:
</p>
<p><strong>Development:</strong><br>
  <a href="https://super-productivity.com/docs/contributing/run-the-development-server/">Run dev server</a> •
  <a href="https://super-productivity.com/docs/contributing/package-the-app/">Package the app</a> •
  <a href="https://super-productivity.com/docs/contributing/build-for-android/">Build for Android</a> •
  <a href="https://super-productivity.com/docs/how-to/run-with-docker/">Run with Docker</a>
</p>
<p><strong>Data Management:</strong><br>
  <a href="https://super-productivity.com/docs/explanation/managing-your-data/">User Data</a> •
  <a href="https://super-productivity.com/docs/reference/issue-integration-comparison/">Issue Providers</a> •
  <a href="https://super-productivity.com/docs/reference/sync-integration-comparison/">Sync Providers</a>
</p>
<p><strong>Customization:</strong><br>
  <a href="https://super-productivity.com/docs/contributing/develop-a-plugin/">Plugins</a> •
  <a href="https://super-productivity.com/docs/reference/theming/">Themes</a>
</p>
<p><strong>APIs:</strong><br>
  <a href="https://super-productivity.com/docs/reference/api/#1-sync-server-rest-api">Sync Server</a> •
  <a href="https://super-productivity.com/docs/reference/api/#2-plugin-api">Plugins</a> •
  <a href="https://super-productivity.com/docs/reference/api/#3-local-rest-api">REST</a>
</p>

## Community

The development of Super Productivity is driven by a wonderful community of users and contributors. Thank you all so much for your support!

<p>
  :eyes:
  <a href='https://github.com/super-productivity/awesome-super-productivity'>
    Check out our awesome curated list of community-created resources about Super Productivity
  </a>
</p>

### :hearts: Contributing

You don't have to be a programmer to help: spread the word, [answer questions](https://github.com/super-productivity/super-productivity/discussions), [report bugs](https://github.com/super-productivity/super-productivity/issues/new), [contribute translations](https://super-productivity.com/docs/contributing/contribute-translations/), build [plugins](https://super-productivity.com/docs/contributing/develop-a-plugin/) or [themes](https://super-productivity.com/docs/reference/theming/), or [sponsor the project](https://github.com/sponsors/johannesjo).

Before opening a pull request, read [CONTRIBUTING.md](CONTRIBUTING.md) and follow the [commit message format](.github/CONTRIBUTING.md#commit-message-format).

[//]: # '[![inlang status badge](https://badge.inlang.com/?url=github.com/super-productivity/super-productivity)](https://fink.inlang.com/github.com/super-productivity/super-productivity?ref=badge)'
[//]: #
[//]: # 'You can use the Fink Localization Editor to edit, lint, and add translations for different languages. [Contribute via fink Guide](https://inlang.com/g/6ddyhpoi).'

### Special Thanks to our Sponsors

A big thank you to all our sponsors!

- **[SignPath.io](https://signpath.io?utm_source=foundation&utm_medium=github&utm_campaign=super-productivity)**: free code signing for our Windows binaries, with a certificate by [SignPath Foundation](https://signpath.org?utm_source=foundation&utm_medium=github&utm_campaign=super-productivity).
- **[Blacksmith](https://www.blacksmith.sh)**: covers all our CI runner minutes for GitHub Actions.

  <a href="https://www.blacksmith.sh"><img alt="CI powered by Blacksmith" src="docs/screens/blacksmith-powered-wob.png" height="60"/></a>

_(If you are, intend to or have been a sponsor and want to be shown here, [please let me know](mailto:contact@super-productivity.com)!)_

## Documentation: Manual versus Automated

There are two sets of docs: the official one, maintained in this repository, and the autonomously generated variant using [DeepWiki.com](https://deepwiki.com/super-productivity/super-productivity). The manually curated version is a more stable and approachable resource designed to help you understand the app from a more human-focused perspective whereas DeepWiki is optimized for explaining the code itself with little regard for context beyond that.

<!-- Official Wiki -->
<h3>Official Wiki</h3>
<p>
  It is preferable to maintain local documentation rather than rely on an external service.
  It is also preferable that the documentation is updated in tandem with the code changes as
  demonstrated in
  <a href="https://github.com/super-productivity/super-productivity/commit/7a51d4b06e414fdcc48e4999197a93eee9cd09da">this commit</a>.
</p>
<p>
  Changes to files within <code>./docs/wiki</code> are linted in CI and published, together with the
  rewritten pages in <code>./docs/public</code>, at
  <a href="https://super-productivity.com/docs/">super-productivity.com/docs</a>. The GitHub Wiki
  only keeps one stub per page that links to its new address.
</p>
<p>
  The wiki is being rewritten page by page into <code>./docs/public</code>, following the
  <a href="docs/documentation-guide.md">documentation guide</a>. There are some automations in development to help reduce the difference between the published docs and the state of the code while retaining a human-in-the-loop.
</p>

<!-- DeepWiki -->
<h3>DeepWiki.com</h3>
<p>
  If you have very specific questions about how the code works or why a bug might be producing
  a particular message it might be useful to
  <a href="https://deepwiki.com/super-productivity/super-productivity">
    <img src="https://deepwiki.com/badge.svg" alt="Ask DeepWiki">
  </a>. It can help "cite your sources" when discussing functionality and code that you don't fully
  understand as part of feature requests or bug reports.
</p>
<p>
  This automated
  <a href="https://diataxis.fr/reference/#reference">reference</a>
  does come with some significant drawbacks:
</p>
<ol>
  <li><strong>Intent:</strong> Describes what code does, not why decisions or tradeoffs were made.</li>
  <li><strong>Staleness:</strong> Will *always* lag behind the code.</li>
  <li><strong>Code-Focused:</strong> Does not provide guides or conceptual explanations.</li>
  <li><strong>Cost:</strong> Potential future cost and higher resource usage than static docs.</li>
</ol>
