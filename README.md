# Capgemini Exceller English Communication Simulator

A standalone React + Vite practice app with eight progressive English communication mock tests. Each test follows a five-module, 26-item blueprint: situational awareness, business reading comprehension, audio listening comprehension, timed workplace speaking, and grammar/sentence correction.

The app uses browser speech synthesis and speech recognition, with a text-entry fallback when microphone access or speech recognition is unavailable. Test results are saved in this browser's local storage; there is no application backend. Practice mode allows module selection, while exam mode runs the modules in a timed, locked sequence. Completed responses include answer explanations or expected-answer comparisons.

## Run locally

```sh
npm install
npm run dev
```

Vite listens on port `5173` on all network interfaces. Open the displayed local URL on this computer, or use `http://<computer-LAN-IP>:5173` on a phone connected to the same Wi-Fi. Speech recognition availability can vary by browser and device; use the in-test text fallback if needed.

## Build

```sh
npm run build
npm run preview
```

The eight question sets are in `src/data/mockTest1.js` through `src/data/mockTest8.js`. Each contains 6 situational MCQs, a 5–7 sentence reading passage with 4 MCQs, a 4–6 sentence audio clip with 4 MCQs, 2 timed speaking prompts, and 10 grammar MCQs. The speaking prompts have separate 25/75-second and 85/210-second preparation/speaking timers. Prior saved results use an older storage key and are kept separate from the current scorecard format.
