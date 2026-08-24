# Digital Footprint Touch Prototype

A local two-screen prototype for the festival sustainability exhibit.

- **Main display:** `/display`
- **Touchscreen tablet:** `/controller`
- **Side-by-side test view:** `/demo`
- **Sustainability quiz:** `/quiz`

The tablet controls the four live bars over a local Socket.IO connection. No Arduino is required.

## Included

- Streaming, AI, gaming and cloud-storage controls
- Touch-friendly rotary dials
- Plus/minus accessibility controls
- Live main-screen bar animation
- Start, calculate and reset flow
- Result profile, breakdown, recommendation and confetti
- Automatic idle reset
- Automatic reconnection
- Local-network operation without festival internet
- A single factor configuration block in `server.js`
- Four six-question quizzes covering AI, sustainability, solar power and makerspace upcycling
- Five-correct prize threshold with an initials-based laser-design SVG download
- Two-screen handoff from the footprint result: questions appear on the display and answers are entered on the tablet

## Run it

1. Install Node.js 18 or newer.
2. Open a terminal in this folder.
3. Install dependencies:

```bash
npm install
```

4. Start the prototype:

```bash
npm start
```

5. Open on the computer connected to the main screen:

```text
http://localhost:3000/display
```

6. Open the tablet controller:

```text
http://YOUR-COMPUTER-IP:3000/controller
```

The server prints the likely tablet URL when it starts.

For initial testing on one computer:

```text
http://localhost:3000/demo
```

## Festival network

Recommended setup:

- Raspberry Pi or mini PC behind the main display
- Travel router creating a private booth Wi-Fi network
- Main board connected to the router by Ethernet
- Tablet connected to the same router by Wi-Fi
- No public internet dependency

Give the computer a fixed IP address or reserve its address in the router.

## Kiosk launch

Open Chromium in kiosk mode on the main board:

```bash
chromium-browser --kiosk http://localhost:3000/display
```

Exact command names vary by operating system.

## Updating the carbon methodology

The prototype calculation factors are deliberately grouped near the top of `server.js`:

```js
const FACTORS = {
  streaming: 0.036,
  ai: 0.00003,
  gaming: 0.050,
  storage: 0.002
};
```

The current assumptions are an IEA 2019 streaming average, Google's 2025 median Gemini text-prompt estimate, Sony's 2019 gaming average, and an operational cloud-storage estimate. They are educational central estimates rather than a personal carbon audit; device, provider, location, electricity mix and workload can materially change the result.

Replace these with the final sourced figures and adjust the explanatory wording before the festival.

## Next integration point

The future festival waste scanner can use the same server and state model. It can be added as another route, for example:

```text
/scanner
```

and send its result to the main display through another Socket.IO event.
