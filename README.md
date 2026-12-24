# Examiner

Leer woordjes met slimme herhaling. Een offline-first PWA voor het oefenen van vocabulaire met spaced repetition.

## Features

- **Woordensets beheren** — Maak sets aan met woordparen in 9 talen (NL, EN, DE, FR, ES, IT, PT, EL, LA)
- **4 oefenmodi** — Flashcards, typen, meerkeuze en quick mode
- **Spaced repetition (SM-2)** — Elke dag staan de woorden klaar die je moet herhalen, over al je sets heen
- **Toetsdatum** — Verdeelt nieuwe woorden over de dagen tot je toets
- **OCR** — Scan woordjes uit foto's of uploads via Tesseract.js
- **AI-generatie** — Genereer woordensets op basis van thema via Google Gemini API
- **Delen via URL** — Deel sets met anderen via gecomprimeerde links (lz-string)
- **Uitspraak** — Luister naar de uitspraak via Web Speech API
- **Statistieken** — Volg je voortgang per woord en per sessie
- **Offline & installeerbaar** — Alle data lokaal in IndexedDB; oefenen en sets beheren werkt zonder internet. Tekstherkenning (OCR) en AI-generatie hebben wel internet nodig
- **Back-up** — Download al je sets en voortgang, en zet ze terug op een ander apparaat

## Aan de slag

```bash
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) in je browser.

Het project gebruikt [Bun](https://bun.sh) als package manager; `bun.lock` is de enige lockfile.

## Scripts

| Commando | Beschrijving |
|---|---|
| `bun run dev` | Start development server |
| `bun run build` | Productie-build |
| `bun run start` | Start productieserver |
| `bun run test` | Draai tests |
| `bun run test:watch` | Tests in watch mode |
| `bun run lint` | Lint check |

## Tech stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Dexie (IndexedDB) · Framer Motion · Tesseract.js · Vitest

## Gemini API (optioneel)

Voor AI-generatie en verbeterde OCR kun je een Google Gemini API-key instellen via de instellingenpagina in de app. Dit is volledig optioneel — alle kernfunctionaliteit werkt zonder.

## Deploy

Deployen kan via [Vercel](https://vercel.com) of elk ander platform dat Next.js ondersteunt.
