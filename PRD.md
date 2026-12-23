# PROJECT: TYPEFLOW — Typing Speed Test

## Role
Act as a senior frontend engineer and UI/UX designer.

Build a polished, minimal, production-quality typing speed test web application called **Typeflow**.

## 1. Tech Stack
- Vite
- React 19
- TypeScript
- Tailwind CSS v4
- shadcn/ui
- Lucide React
- LocalStorage for persistent history

Do not introduce a backend, database, authentication, or unnecessary dependencies.

## 2. Design Direction

Create a clean, premium, minimal interface inspired by Monkeytype, Linear, and Raycast.

Visual requirements:
- Dark charcoal/navy background.
- Soft sky-blue accent color.
- Modern monospace typography for the typing area.
- Clear visual hierarchy.
- Generous whitespace.
- Subtle transitions and micro-interactions.
- Responsive desktop and mobile layouts.

Avoid:
- Excessive gradients.
- Neon glow effects.
- Unnecessary cards.
- Excessive rounded containers.
- Generic AI-generated dashboard aesthetics.
- Decorative elements without functional purpose.

The typing experience must be the visual centerpiece.

## 3. Core Features

### A. Typing Test
- Display a randomly selected passage.
- Support 15, 30, 60, and 120-second modes.
- Start the timer on the first typed character.
- Highlight correct characters.
- Highlight incorrect characters.
- Highlight the current typing position.
- Prevent typing beyond the passage length.
- Automatically finish when time expires or the passage is completed.

### B. Live Statistics
Display:
- Current WPM.
- Raw WPM.
- Accuracy percentage.
- Correct characters.
- Incorrect characters.
- Remaining time.

Use accurate calculations and avoid division-by-zero issues.

### C. Results Screen
After the test, show:
- Final WPM.
- Raw WPM.
- Accuracy.
- Correct and incorrect characters.
- Test duration.

Include a clear restart action.

### D. History
- Save the latest 10 completed tests.
- Persist data in LocalStorage.
- Show date, WPM, accuracy, and duration.
- Allow deleting individual records.
- Handle missing or corrupted LocalStorage data gracefully.

### E. Keyboard Controls
- Tab + Enter: restart test.
- Escape: reset or exit the result screen.
- Ensure keyboard controls do not interfere with normal typing.

## 4. Architecture

Use clean and maintainable code.

Suggested structure:

src/
  components/
    typing/
      TypingArea.tsx
      TypingStats.tsx
      TypingTimer.tsx
      TypingResults.tsx
    layout/
      Header.tsx
      Footer.tsx
  hooks/
    useTypingTest.ts
    useTypingHistory.ts
  data/
    passages.ts
  lib/
    calculations.ts
    storage.ts
  types/
    typing.ts
  App.tsx

Adjust the structure if a simpler architecture is more appropriate.

Avoid overengineering and unnecessary abstractions.

## 5. Engineering Requirements

- Use strict TypeScript.
- Avoid `any` unless absolutely necessary.
- Separate business logic from UI components.
- Prevent unnecessary React re-renders.
- Clean up event listeners and intervals.
- Handle timer lifecycle correctly.
- Use semantic HTML and accessible controls.
- Keep components reasonably small.
- Avoid duplicated logic.

## 6. Testing

Implement tests for:
- WPM calculation.
- Accuracy calculation.
- Timer behavior.
- Correct and incorrect character detection.
- Restart behavior.
- LocalStorage persistence.

Run the application and validate the UI in a real browser using Playwright or Chrome DevTools MCP when available.

Fix all critical errors before completion.

## 7. Workflow

Work in these stages:

1. Inspect the existing repository.
2. Identify the current setup and dependencies.
3. Create a concise implementation plan.
4. Implement the core typing engine.
5. Build the interface.
6. Implement statistics and history.
7. Add automated tests.
8. Run the development server.
9. Test the application in a browser.
10. Fix issues and provide a final report.

Do not skip testing.

Do not install unnecessary packages.

Do not overwrite existing project files without inspecting them first.

Do not push anything to GitHub.

## 8. Definition of Done

The project is complete only when:
- All core features work.
- Statistics are mathematically correct.
- Timer behaves correctly.
- History survives browser refreshes.
- UI is responsive.
- Tests pass.
- No critical browser console errors remain.

At the end, summarize:
- Features implemented.
- Architecture decisions.
- Tests performed and their results.
- Known limitations.