## Quick Replies Chat Participant (VS Code / Cursor)

This extension adds a chat participant `@yourAgent` (shown as **Quick Replies Agent**) that can render **clickable buttons** for A/B/C-style choices and provide **suggested follow-ups** using the **VS Code Chat Participant API**.

### Development

- **Install deps**: `npm install`
- **Build**: `npm run compile`
- **Run (manual smoke test)**:
  - open this folder in VS Code
  - press `F5` (Extension Development Host)
  - open Chat and message `@yourAgent`
- **Package VSIX**: `npm run package`

### Usage

Open the Chat view and send a message to `@yourAgent`.

#### QuickReply block (YAML)

````text
@yourAgent
```quickreply
question: "Continue with step 2?"
choices:
  - key: "A"
    label: "Yes, proceed"
  - key: "B"
    label: "Stop and show plan"
  - key: "C"
    label: "Clarify risks"
default: "A"
```
````

#### Plain text options

```text
@yourAgent
Continue with step 2?
A) Yes, proceed
B) Stop and show plan
C) Clarify risks
```

### Commands

- **Quick Replies: Insert Example Block** (`quickReplies.insertExampleBlock`)
- **Quick Replies: Show Help** (`quickReplies.showHelp`)
- **Quick Replies: Show Example** (`quickReplies.showExample`)

### Settings

- `quickReplies.format`: `yaml | json | auto`
- `quickReplies.onSelect`: `echoKey | echoLabel | customTemplate | continue`
- `quickReplies.customTemplate`: string, e.g. `I choose {key}: {label}`
- `quickReplies.maxChoices`: number (default 8)

### Publishing note (Cursor)

Cursor typically installs VS Code extensions from **Open VSX**. This repo ships a VSIX via `npm run package`; publishing to Open VSX can be added as a separate release step.
