---
id: AgDR-0061
timestamp: 2026-05-07T17:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/frontend/apps/web/package.json
    sha256: da3a8a6bc0fd8e4375b856bd8e45b277e39007d6b30d0603b9f8bf0413d06f71
---

# `emoji-mart` v5 as the emoji picker library

> In the context of a React paved-road needing an emoji picker for user-content fields, where emoji-mart v5 is React emoji picker with i18n + skin-tone support, I decided emoji-mart v5 as emoji picker library, to achieve mature React emoji UX, accepting emoji-mart's bundle weight (~250kb).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`emoji-mart` v5 + `@emoji-mart/react` + `@emoji-mart/data`** | MIT; ~1.2M weekly dl; Missive (B2B team email) org-backed; lazy data loading; Web Component core; dark mode auto; i18n; OLS production; 0 tokens | Data ~1 MB (must lazy load) |
| `emoji-picker-react` (ealush) | MIT; React-native | Data bundled inline (~900 KB initial bundle penalty regardless of picker usage); React-only |
| `react-emoji-picker` | N/A | Multiple incompatible packages under same name; no org backing |
| Native OS emoji keyboard only | No dep | No cross-platform consistent UX; no search/category/skin-tone |
| Custom emoji grid | No dep | 1500+ emoji × categories × search × skin tones = non-trivial |

## Decision

Adopt **`emoji-mart` v5 + `@emoji-mart/react` + `@emoji-mart/data`** as the canonical emoji picker stack **because** the Missive org (B2B SaaS team email) maintains this library for their own production product, ensuring long-term maintenance alignment with our B2B SaaS context; the Web Component core + separate `@emoji-mart/data` lazy loading are the key differentiators over alternatives that bundle emoji data in the initial JS payload. 0 tokens.

### 1. Install

```bash
pnpm add emoji-mart @emoji-mart/react @emoji-mart/data
```

### 2. Lazy data loader hook

```ts
// apps/web/src/lib/emoji-mart-data.ts
import { useEffect, useState } from 'react';
import i18next from 'i18next'; // per AgDR-0051

interface EmojiMartData {
 data: unknown;
 i18n: unknown;
}

export function useEmojiMartData(open: boolean): EmojiMartData | null {
 const [payload, setPayload] = useState<EmojiMartData | null>(null);

 useEffect(() => {
 if (!open || payload) return;
 const lang = i18next.language.split('-')[0]; // 'fr-FR' → 'fr'
 Promise.all([
 import('@emoji-mart/data'),
 // Graceful fallback to 'en' if language not available
 fetch(`https://cdn.jsdelivr.net/npm/@emoji-mart/data/i18n/${lang}.json`)
.then((r) => (r.ok ? r.json() : null))
.catch(() => null),
 ]).then(([mod, i18n]) => setPayload({ data: mod.default, i18n }));
 }, [open, payload]);

 return payload;
}
```

> **Self-hosting alternative**: copy `node_modules/@emoji-mart/data/sets/14/native.json` to `apps/web/public/emoji-data.json` via Vite's `publicDir` and fetch from `/emoji-data.json` to avoid runtime third-party CDN dependency.

### 3. Emoji picker inside shadcn Popover

```tsx
// apps/web/src/components/emoji-picker/emoji-picker.tsx
import { useState } from 'react';
import Picker from '@emoji-mart/react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'; // shadcn
import { Smile } from 'lucide-react'; // per AgDR-0056
import { useEmojiMartData } from '@/lib/emoji-mart-data';

interface EmojiPickerProps {
 onEmojiSelect: (emoji: string) => void;
}

export function EmojiPicker({ onEmojiSelect }: EmojiPickerProps) {
 const [open, setOpen] = useState(false);
 const emojiData = useEmojiMartData(open);

 return (
 <Popover open={open} onOpenChange={setOpen}>
 <PopoverTrigger asChild>
 <button aria-label="Insert emoji" className="rounded p-1 hover:bg-accent">
 <Smile aria-hidden className="size-4" />
 </button>
 </PopoverTrigger>
 <PopoverContent className="w-auto p-0 border-0 shadow-lg" side="top" align="start">
 {emojiData ? (
 <Picker
 data={emojiData.data}
 i18n={emojiData.i18n ?? undefined}
 theme="auto"
 onEmojiSelect={(emoji: { native: string }) => {
 onEmojiSelect(emoji.native); // Unicode string: "👋🏽"
 setOpen(false);
 }}
 />
 ) : (
 <div className="flex items-center justify-center size-[352px]">
 <span className="text-muted-foreground text-sm">Loading…</span>
 </div>
 )}
 </PopoverContent>
 </Popover>
 );
}
```

### 4. Usage in chat input

```tsx
// apps/web/src/scenes/chat/components/message-input.tsx
import { EmojiPicker } from '@/components/emoji-picker/emoji-picker';

export function MessageInput() {
 const [message, setMessage] = useState('');

 return (
 <div className="flex items-end gap-2 border rounded-lg px-3 py-2">
 <textarea
 value={message}
 onChange={(e) => setMessage(e.target.value)}
 className="flex-1 resize-none bg-transparent text-sm outline-none"
 rows={1}
 placeholder="Write a message…"
 />
 <EmojiPicker onEmojiSelect={(emoji) => setMessage((prev) => prev + emoji)} />
 </div>
 );
}
```

### 5. Storing emoji reactions (Unicode, not shortcodes)

```ts
// Store as Unicode string in the backend (per AgDR-0084 Prisma)
// ✓ CORRECT: store "👋🏽" (Unicode, portable across all clients)
// ❌ WRONG: store ":wave::skin-tone-4:" (shortcode, renderer-dependent)

// Prisma schema:
// model Reaction {
// emoji String // "👋🏽" — stored as Unicode
// }
```

### 6. Trip wires documented

- **Self-host emoji data**: if CSP policy forbids fetching from `cdn.jsdelivr.net` at runtime, copy `@emoji-mart/data` JSON to `apps/web/public/emoji-data.json` via a Vite copy plugin and fetch from `/emoji-data.json` — no CDN at runtime
- **Custom emoji set** trip wire: if the product needs custom brand emoji (company-specific stickers), emoji-mart v5 supports a `custom` prop array of `{id, name, emojis: [{id, name, skins: [{src}]}]}` — add as an additional category without replacing native emoji data; activate only when product branding requires it
- **Emoji version compatibility** trip wire: if user feedback reports missing/broken emoji glyphs on Windows 10 or older Android, switch from `set="native"` (implicit default) to `set="twitter"` or `set="apple"` — these render raster images (bundled in `@emoji-mart/data`) instead of OS glyphs, increasing data payload but guaranteeing consistent rendering

## Consequences

### Cost

emoji-mart MIT + @emoji-mart/react MIT + @emoji-mart/data MIT = **€0/mo**. Zero new vendor. OLS production validated.

### Anti-patterns explicitly forbidden

- Static `import data from '@emoji-mart/data'` at module top-level (adds ~1 MB to initial bundle regardless of picker usage)
- Custom `onClick` outside-click handler instead of shadcn `<Popover>` (brittle mobile, no focus-trap, no keyboard dismiss)
- `theme="light"` or `theme="dark"` hardcoded (ignores user dark mode preference)
- Storing emoji shortcodes (`:wave:`) instead of Unicode strings ("👋") in the database (shortcodes are renderer-dependent)
- `emoji-picker-react` (bundled data = initial bundle penalty)
- Unvetted `react-emoji-picker` packages (multiple incompatible packages under same name on npm)

### Token budget

McKinley innovation tokens spent: **0**. emoji-mart is the B2B SaaS boring incumbent for emoji pickers, ~1.2M weekly downloads, Missive org-backed, MIT, OLS production validated.

## Baseline & Deviations

**Baseline:** [missive/emoji-mart README + @emoji-mart/react docs](https://github.com/missive/emoji-mart) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260503015836/https://github.com/missive/emoji-mart
**SourceTier:** community-repo
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Data loading | README examples `import data from '@emoji-mart/data'` statically | Lazy dynamic `import('@emoji-mart/data')` triggered when Popover opens; CDN fallback or self-hosted JSON | Static import adds ~1 MB to initial bundle even when picker never opens |
| Container | README shows `<Picker>` standalone with custom outside-click | Wrapped in shadcn `<Popover>` (Radix primitive per AgDR-0047) | Focus management, Escape dismiss, mobile dismissal handled by Radix; WCAG keyboard nav |
| Theme | `light`, `dark`, or `auto` all valid | Mandatory `theme="auto"` | Respects user/system dark mode without coupling to custom theme context |
| Selection payload | README shows storing emoji shortcodes or native | Store Unicode `emoji.native` only ("👋🏽"); never shortcodes (`:wave:`) | Shortcodes are renderer-dependent and non-portable across clients |

## Artifacts

- Data loader hook: `apps/web/src/lib/emoji-mart-data.ts`
- Picker component: `apps/web/src/components/emoji-picker/emoji-picker.tsx`
- Consumer: `apps/web/src/scenes/chat/components/message-input.tsx`
- Reaction storage: `emoji String` column on `Reaction` Prisma model (Unicode, not shortcode)

External sources:

- [missive/emoji-mart — GitHub (MIT)](https://github.com/missive/emoji-mart)
- [emoji-mart on npm (v5.6.x)](https://www.npmjs.com/package/emoji-mart)
- [@emoji-mart/react on npm](https://www.npmjs.com/package/@emoji-mart/react)
- [@emoji-mart/data on npm](https://www.npmjs.com/package/@emoji-mart/data)
- [emoji-picker-react bundle size issue #316 (data bundled inline)](https://github.com/ealush/emoji-picker-react/issues/316)
- [shadcn/ui Popover primitive (Radix UI)](https://ui.shadcn.com/docs/components/popover)
