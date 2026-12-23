# Capgemini Exceller English Communication Simulator

A standalone React + Vite practice app with eight progressive English communication mock tests. It uses browser speech synthesis and speech recognition, with a text-entry fallback when microphone access or speech recognition is unavailable. Test results are stored in the browser's local storage; there is no application backend.

The eight modules include read aloud, listen and repeat, sentence builds, story retelling, open speaking, grammar and sentence correction, workplace situational MCQs, and reading comprehension.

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

The eight question sets are in `src/data/mockTest1.js` through `src/data/mockTest8.js`. The dashboard supports free-navigation practice mode and a timed, sequential exam mode.
