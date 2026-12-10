import {
  data,
  label,
  List,
  ListItem,
} from "../agua";

export function AboutPage() {
  return (
    <article className="about-shell">
      <header className="about-header">
        <span className="demo-eyebrow">Architecture · Agua v0.1</span>
        <h1 className="about-title">
          A typed design space for interfaces built with coding agents.
        </h1>
        <p className="about-lead">
          Models default to slop: neon button glows, stray close buttons, synonym drift, and
          untyped Tailwind strings. Agua replaces soft prompt instructions with compile-time
          boundaries—locking visual tokens, component structure, and UX copy into TypeScript.
        </p>
      </header>

      <section className="about-section">
        <h2 className="about-h2">1. Headless behavior, closed surface</h2>
        <p className="about-p">
          Agua builds directly on <strong>Base UI</strong> (<code>@base-ui/react</code>) for
          focus management, portals, tooltips, and keyboard navigation—without a shadcn{" "}
          <code>className</code> + <code>cn()</code> layer in between. Public components omit{" "}
          <code>className</code> and <code>style</code> completely. Every size, variant, and
          intent is a closed union.
        </p>
        <div className="about-metrics">
          <div className="about-metric">
            <span className="about-metric-value">+8px</span>
            <span className="about-metric-label">Button scale vs shadcn (40 / 44 / 48px)</span>
          </div>
          <div className="about-metric">
            <span className="about-metric-value">Display P3</span>
            <span className="about-metric-label">Wide-gamut blue, red &amp; green in OKLCH</span>
          </div>
          <div className="about-metric">
            <span className="about-metric-value">0</span>
            <span className="about-metric-label">Raw string or className props on public UI</span>
          </div>
        </div>
      </section>

      <section className="about-section">
        <h2 className="about-h2">2. Tonal surfaces &amp; P3 color</h2>
        <p className="about-p">
          Typography runs on <strong>ABC Oracle</strong> across a strict 6-size ramp on a 16px
          base with a 12px floor (<code>12 / 14 / 16 / 20 / 24 / 32px</code>). Surfaces rely on
          ultra-fine achromatic tonal stepping (
          <code>#ffffff</code> canvas, <code>#f7f7f7</code> containers, <code>#f0f0f0</code>{" "}
          hover, borderless modals) with a matching dark charcoal scale—zero backdrop blur and
          zero drop-shadow clutter.
        </p>
        <p className="about-p">
          Chromatic accents (blue, red, and blue-emerald green) are declared in{" "}
          <code>color(display-p3 ...)</code> and derived into hover, tint, and foreground tokens
          via <code>color-mix(in oklch, ...)</code> so derived states stay inside the P3 gamut.
        </p>
      </section>

      <section className="about-section">
        <h2 className="about-h2">3. Making illegal UI unrepresentable</h2>
        <p className="about-p">
          Instead of writing rules in <code>AGENTS.md</code> and hoping a model remembers them
          40k tokens later, structural invariants live in component signatures:
        </p>
        <pre className="about-code">
          <code>{`// Button: loading is only legal on AsyncCommand (progress is a substate of Command)
<Button kind="label" command={syncSource} loading={syncing} />

// ConfirmModal: destructive verbs require consequence + reversibility
<ConfirmModal
  action={lexicon.action("delete", "workspace")}
  consequence={prose("All docs and sources will be permanently removed.")}
  reversibility="permanent"
/>`}</code>
        </pre>
        <p className="about-p">
          <code>Modal</code> and <code>Popover</code> own their headers with no close-button
          slot—making an <code>×</code> button structurally impossible—reject{" "}
          <code>command(&quot;Close&quot;)</code> at compile time, and cap footers at one primary
          and one secondary action. <code>ListItem</code> discriminates cleanly between{" "}
          <code>action</code>, <code>link</code>, and <code>static</code> rows.
        </p>
      </section>

      <section className="about-section">
        <h2 className="about-h2">4. Typed UX copy &amp; domain lexicons</h2>
        <p className="about-p">
          Raw <code>string</code> is the <code>any</code> of UX writing. Agua reduces copy to
          four unambiguous types—<code>Command</code> (sync or async with a built-in{" "}
          <code>progress</code> substate), <code>Label</code> (single-line, no trailing period),{" "}
          <code>Prose</code> (full sentences), and <code>Data</code> (raw runtime values like{" "}
          <code>$500</code> or <code>0x71C9…</code>).
        </p>
        <pre className="about-code">
          <code>{`const uniswap = createLexicon({
  nouns: {
    wallet: { singular: "wallet", plural: "wallets", article: "a", countable: true },
    fees:   { plural: "fees", pluralOnly: true },
  },
  verbs: {
    connect: { ..., objects: ["wallet"] }, // "connect" + "fees" fails tsc
    collect: { ..., objects: ["fees"] },   // → "Collect fees" / "Fees collected"
    swap:    { ..., preposition: "for", slots: { object: slot<Token>(), target: slot<Token>() } },
  },
});`}</code>
        </pre>
        <p className="about-p">
          Selectional restrictions (<code>objects</code>) stop nonsense pairings at compile time,
          while typed runtime slots and prepositions handle real-world actions like{" "}
          <code>Swap ETH for USDC</code> and <code>Approve USDC</code> without falling back to
          untyped strings.
        </p>
      </section>

      <section className="about-section">
        <h2 className="about-h2">5. Where the type system stops</h2>
        <p className="about-p">
          Types can enforce token discipline, grammar, vocabulary, state completeness, and
          destructive-action hygiene—roughly 80% of repetitive UI surface area. They cannot prove
          whether a mental model is clear, a layout feels calm, or a sentence has voice. The goal
          isn&apos;t to replace human taste; it&apos;s to lock in taste once so agents can&apos;t
          erode it at speed.
        </p>
      </section>

      <section className="about-section">
        <div className="demo-section-head">
          <h2 className="demo-section-title">System modules</h2>
          <span className="demo-section-meta">src/agua/</span>
        </div>

        <List surface="glass" aria-label={label("System modules")}>
          <ListItem
            kind="static"
            leading={{ kind: "monogram", text: "TK" }}
            title={label("tokens/types.ts + styles/agua.css")}
            subtitle={label("Closed unions, +8px scale, fine tonal surfaces & Display-P3 OKLCH colors")}
            trailing={{ kind: "badge", label: label("Visual"), intent: "accent" }}
          />
          <ListItem
            kind="static"
            leading={{ kind: "monogram", text: "CP" }}
            title={label("copy/types.ts + copy/lexicon.ts")}
            subtitle={label("4 copy types (Command, Label, Prose, Data) + selectional lexicon v2")}
            trailing={{ kind: "badge", label: label("Copy"), intent: "positive" }}
          />
          <ListItem
            kind="static"
            leading={{ kind: "monogram", text: "UI" }}
            title={label("Button · ListItem · Modal · Popover · TextField")}
            subtitle={label("Base UI primitives wrapped in sum types with zero className escape hatches")}
            trailing={{ kind: "badge", label: label("Strict"), intent: "neutral" }}
          />
          <ListItem
            kind="static"
            leading={{ kind: "monogram", text: "TS" }}
            title={label("typeTests.ts")}
            subtitle={label("Compile-time @ts-expect-error proofs verified on every tsc --noEmit")}
            trailing={{ kind: "meta", text: data("15 proofs") }}
          />
        </List>
      </section>
    </article>
  );
}
