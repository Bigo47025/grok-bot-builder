<div align="center">

<a href="https://bigo47025.github.io/grok-bot-builder/"><img src="docs/hero.png" alt="Grok Bot Builder screenshot" width="100%"></a>

# Grok Bot Builder

**A wizard that turns a bot idea into clear, copy-ready instructions, routines and rules.**

<a href="https://bigo47025.github.io/grok-bot-builder/"><img alt="Live demo" src="https://img.shields.io/badge/Live_demo-open-f97316?style=for-the-badge&logo=githubpages&logoColor=white"></a>
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black">
<img alt="HTML5" src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white">
<img alt="CSS" src="https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white">
<a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-3fb950?style=for-the-badge"></a>

### [Open the live app →](https://bigo47025.github.io/grok-bot-builder/)

</div>

A step-by-step wizard for planning an AI bot before you build it. Answer a few questions and get a clean, copy-ready setup: a short description, a full instructions text, one prompt per routine, and a summary card. A built-in quality checker points out vague rules, missing approval steps and instructions that contradict each other.

> Unofficial fan project, not affiliated with xAI or Grok. It uses no logos, makes no network calls, and everything it shows is an invented example.

## Features

Eight steps, each with a live preview of the instructions text:

1. **Job and goal**: what the bot does, who it works for, what "done well" looks like
2. **Name, persona and tone**: five sliders (casual to formal, direct to warm, detailed to brief, serious to playful, waits to proactive) with a sample reply that changes as you move them
3. **Who is in charge**: who the bot takes instructions from, and how to treat everyone else
4. **Hard rules**: ask-first settings for sending, posting and buying, a privacy line, and your own rules
5. **Connected apps**: which apps it may use and whether each is read-only or can act
6. **Routines**: schedules or "tell me when" triggers, with a **cron helper** that builds and explains the schedule in plain English and shows the next run times
7. **Skills and checklists**: repeatable procedures with steps the bot must follow
8. **Review and export**: bot description, instructions, routine prompts and a summary card

Also:

- **Seven starter templates**: household manager, news digest, deal watcher, fitness coach, small-business social manager, study buddy and trip planner (you can also start blank)
- **Quality checker** (0 to 100) that flags vague rules ("be careful"), missing approval steps for sending, posting or buying, and conflicting instructions
- **Markdown and JSON export and import**. A Markdown file holds a hidden JSON block, so you can paste it back later and keep editing
- Draft is saved in your browser automatically

## Screenshots

| Pick a template | Tone sliders and live preview |
| :---: | :---: |
| <img src="docs/screenshots/start.png" width="420" alt="Template picker on the first step"> | <img src="docs/screenshots/tone.png" width="420" alt="Tone sliders with a sample reply and the instructions preview"> |

| Quality checker | Cron helper |
| :---: | :---: |
| <img src="docs/screenshots/quality.png" width="420" alt="Quality checker flagging a missing approval step"> | <img src="docs/screenshots/routines.png" width="420" alt="Routine editor with the cron helper showing Every Wednesday at 6:30 PM"> |

| Review and export |
| :---: |
| <img src="docs/screenshots/review.png" width="420" alt="Final step with description, instructions, routine prompts and summary card"> |

## How it works

### How the checker works

It is a set of plain rules, not an AI model. It looks for vague words in rules, routines that send, post or buy with no approval step, a missing "who gives instructions" answer, empty or invalid routine schedules, and pairs of instructions that pull in opposite directions (for example a brief tone next to a rule asking for detailed answers). Treat it as a second pair of eyes, not a guarantee.

## Privacy

Your draft is stored only in this browser's local storage. Nothing is uploaded, and there is no account. Export is a file you download yourself.

## Tech

- JavaScript
- HTML
- CSS
- No build step, no framework, no server: static files on GitHub Pages

## Run locally

```sh
git clone https://github.com/Bigo47025/grok-bot-builder.git
cd grok-bot-builder
```

No build step and no packages.

```bash
python3 -m http.server 8000     # then open http://localhost:8000
node tests/test_core.js         # unit checks for the logic
```

## Project structure

```text
grok-bot-builder/
├── assets/
│   ├── css/  # styles
│   │   └── styles.css  # The page and the wizard
│   ├── img/  # icons and images
│   │   └── icon.svg
│   └── js/  # app code
│       ├── app.js  # The page and the wizard
│       ├── core.js  # Quality checker, cron helper, instruction and prompt generator,…
│       └── templates.js  # The starter templates (all invented)
├── docs/  # Screenshots used in this README
│   ├── screenshots/  # screenshots used in this README
│   │   ├── mobile.png
│   │   ├── quality.png
│   │   ├── review.png
│   │   ├── routines.png
│   │   ├── start.png
│   │   └── tone.png
│   ├── hero.png  # README hero image
│   └── social-preview.png  # 1280×640 link preview image
├── tests/  # automated tests
│   ├── shots.js  # Headless Chrome script that exercises the page and captures the…
│   └── test_core.js  # Node checks for the logic
├── index.html  # the page (GitHub Pages serves it from the repo root)
├── LICENSE  # MIT
└── README.md
```

## License

Released under the [MIT License](LICENSE).

MIT. See [LICENSE](LICENSE).

Unofficial fan project, not affiliated with xAI or Grok.
