Build me a minimal single-page web app for practicing piano improvisation with editable spinning wheels.

Goal
Create a clean, minimalistic web app where I can spin a wheel to randomly choose what to practice. The main use case is piano improvisation practice, for example randomly selecting a key to play in. I also want to create additional wheels later for other practice categories, such as songs, chord progressions, voicings, or exercises.

Core requirements
1. The UI must be minimalistic.
   - No unnecessary descriptions, helper text, tutorial text, or decorative clutter.
   - Keep the interface clean and focused.
   - Prioritize simplicity and usability.

2. Editable wheel
   - I want to start with a wheel that contains only one section: C.
   - I must be able to add, edit, delete, and reorder sections at any time.
   - Over time I want to expand the key wheel until it has 12 sections for all 12 keys.
   - The wheel should visually update immediately when sections change.
   - Spinning the wheel should randomly select one section and clearly show the result.

3. Multiple wheels
   - I must be able to create multiple wheels.
   - Each wheel should have:
     - a name
     - a list of editable items/sections
   - I must be able to switch between wheels easily.
   - I must be able to add and delete wheels.
   - Example wheels I may create later:
     - Keys
     - Songs
     - Chord progressions
     - Left-hand patterns
     - Rhythm ideas

4. Import and export JSON
   - I want to export all app data as JSON for backup.
   - I want to import JSON to restore my wheels.
   - The JSON structure should be simple and human-readable.
   - Add buttons for:
     - Download JSON
     - Import JSON
   - Validate imported JSON and fail gracefully if invalid.

5. Persistence
   - Save data automatically in localStorage so my wheels remain after refresh.
   - Importing JSON should replace current state only after successful validation.

Technical requirements
- Use plain HTML/CSS/JavaScript OR React if you think React is cleaner.
- Prefer a single-page app.
- Use Chart.js only if it is genuinely helpful, but do not force it.
- If Chart.js is not the best fit for an editable spinning wheel, use SVG or canvas instead.
- Do not add a backend.
- Everything should run locally in the browser.
- Keep dependencies minimal.

UX requirements
- The wheel should feel smooth when spinning.
- The selected result should be obvious.
- Editing should be quick and frictionless.
- Make the app look elegant and modern, but still very minimal.
- Avoid bright noisy colors. Neutral tones are preferred.
- The layout should work well on desktop first, and still be usable on tablet/mobile.

Data model
Use a structure similar to this:

{
  "wheels": [
    {
      "id": "keys",
      "name": "Keys",
      "items": [
        { "id": "c", "label": "C" }
      ]
    }
  ],
  "activeWheelId": "keys"
}

Deliverables
Please generate:
1. The full code for the app
2. Clear file structure
3. A short explanation of how to run it
4. Sensible defaults so I can use it immediately
5. Clean, readable code

Initial default content
Create one default wheel:
- Name: Keys
- Items:
  - C

Nice-to-have features if simple
- Duplicate a wheel
- Reset a wheel
- Reorder items by drag and drop
- Keyboard-friendly interactions
- Optional “spin again” button
- Optional highlight animation for the winning section

Important
Do not over-explain inside the UI.
Do not add unnecessary text content.
Focus on minimalism, editability, and a polished spinning-wheel experience.