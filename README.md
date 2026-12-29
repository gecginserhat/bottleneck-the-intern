# Bottleneck: The Intern

A 3D internship game set in a wheel factory. It runs in the browser, on phone or desktop, in English and Turkish.

**[Play it here](https://gecginserhat.github.io/bottleneck-the-intern/)**

[![The factory: casting press, machining, paint booth and shipping](docs/cover.jpg)](https://gecginserhat.github.io/bottleneck-the-intern/)

You are the new engineering intern and the line is losing money. Every week you work in one unit and solve one problem:

1. **Get the job.** Your manager describes the problem by mail.
2. **Investigate.** Watch the line, time the machines, talk to operators, read the records.
3. **Propose.** Choose the cause, the findings that show it and what should change.
4. **See the result.** The change is applied to the line and the simulation works out the outcome.

There are three fields (industrial, mechanical, electrical and electronics) and nine cases. You can also skip the internship and run the whole plant for 30 days: fix problems, add or remove machines and people, and watch the cash.

![Counting wheels, talking to the foreman, running the plant](docs/screens.jpg)

The factory, the people and all numbers are fictional.

## Run it locally

There is no build step. Serve the folder with any static server and open it:

```sh
python3 -m http.server 8000
```

Then go to `http://localhost:8000`. The page loads three.js and its fonts from a CDN, so it needs an internet connection. Progress is saved in the browser only.

## How the code is laid out

| Path | What it holds |
| --- | --- |
| `index.html`, `ana.js` | Start-up, language choice, page flow |
| `sahne.js` and the other root files | The three.js scene, camera, lighting, sound |
| `oyun/` | Game rules and simulation, separate from the interface |
| `arayuz/` | Interface screens |
| `vakalar/` | The cases, as JSON |
| `model/` | 3D models, as JSON |
| `en/` | English copy, generated from the Turkish source. Do not edit by hand |
| `tools/translate/` | The generator and the dictionary behind `en/` |

The source text and file names are Turkish. After changing the Turkish source, rebuild the English copy:

```sh
cd tools/translate && npm install && npm run build
```

It stops with a list if a sentence has no translation yet.

## Türkçe

Bir jant fabrikasında geçen 3D staj oyunu. Hattı izler, çalışanlarla konuşur, darboğazı bulur ve yöneticine kanıtlarsın. Oyun İngilizce açılır; dili başlangıç ekranından ya da menüden Türkçe yapabilirsin. Fabrika, kişiler ve bütün sayılar kurgudur.

---

Made with [Claude Code](https://claude.com/claude-code).
