# Radiology Timer 2026

A compact, always-on-top Windows timer for reading radiology studies. It keeps two clocks visible at once:

- The purple upper clock counts total time on the current study.
- The orange lower clock counts down the current target and can be restarted repeatedly without changing the study clock.
- The countdown gradually deepens toward red, pulses during the final two minutes, pulses faster during the final twenty seconds, and turns blue at zero.

The app itself uses icons, color, and numbers rather than visible instructions.

## Use

1. Press the round play icon to start or pause both clocks.
2. Click the lower clock and choose a number to restart only the countdown. Hold a number to replace that preset with a custom number of minutes.
3. Click the upper clock, then press the large purple restart icon to begin the next study. This is the only action that resets both clocks.
4. When the countdown reaches zero, it turns blue; the upper study clock keeps running.
5. Use the small play-in-a-circle icon in the title bar to hide or restore the central play/pause button. The desktop window shrinks or grows with it.

The window is freely resizable down to a compact timer-only view. The purple elapsed clock is intentionally smaller and quieter than the countdown.

## Windows download

Open the repository's **Releases** page, download `Radiology-Timer-2026.exe`, and run it. It is a portable app, so no installer or administrator access is normally required. Windows SmartScreen may show a warning because the app is not code-signed; use **More info → Run anyway** if your workplace policy permits it.

## Development

```powershell
npm install
npm test
npm start
```

Create the portable Windows executable with:

```powershell
npm run dist
```
