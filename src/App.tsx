import { useEffect, useState } from "react";
import { DialRoot, useDialKit } from "dialkit";
import "dialkit/styles.css";
import {
  AGUA_TYPE_PX,
  AGUA_TYPE_STEPS,
  AGUA_TYPE_VAR,
  AguaToaster,
  Button,
  command,
  ConfirmModal,
  createLexicon,
  data,
  label,
  List,
  ListItem,
  Modal,
  Popover,
  prose,
  Select,
  showToast,
  Switch,
  Textarea,
  TextField,
} from "./agua";
import { AboutPage } from "./demos/AboutPage";
import { FinanceApp } from "./demos/FinanceApp";
import { GalleryApp } from "./demos/GalleryApp";
import "./demos/demos.css";
import "./showcase.css";

const lexicon = createLexicon({
  nouns: {
    workspace: { singular: "workspace", plural: "workspaces", article: "a", countable: true },
    doc: { singular: "doc", plural: "docs", article: "a", countable: true },
    source: { singular: "source", plural: "sources", article: "a", countable: true },
  },
  verbs: {
    create: { base: "create", gerund: "creating", past: "created", danger: "safe", objects: ["doc"] },
    export: { base: "export", gerund: "exporting", past: "exported", danger: "safe", objects: ["doc"] },
    archive: { base: "archive", gerund: "archiving", past: "archived", danger: "reversible", objects: ["doc"] },
    delete: { base: "delete", gerund: "deleting", past: "deleted", danger: "destructive", objects: ["workspace", "doc"] },
    sync: { base: "sync", gerund: "syncing", past: "synced", danger: "safe", objects: ["source"] },
  },
});

const createDoc = lexicon.action("create", "doc");
const exportDoc = lexicon.action("export", "doc");
const syncSource = lexicon.action("sync", "source");
const archiveDoc = lexicon.action("archive", "doc");
const deleteWorkspace = lexicon.action("delete", "workspace");

function PlusIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none">
      <path d="M10 4.5V15.5M4.5 10H15.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function LayersIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none">
      <path
        d="M10 3.5L16.5 7L10 10.5L3.5 7L10 3.5Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 10.25L10 13.75L16.5 10.25M3.5 13.5L10 17L16.5 13.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none">
      <path
        d="M4.5 6H15.5M8 6V4.5C8 4 8.4 3.5 9 3.5H11C11.6 3.5 12 4 12 4.5V6M6 6L6.7 15.5C6.8 16.1 7.3 16.5 7.9 16.5H12.1C12.7 16.5 13.2 16.1 13.3 15.5L14 6"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none">
      <path
        d="M10 2.75L11.8 8.2L17.25 10L11.8 11.8L10 17.25L8.2 11.8L2.75 10L8.2 8.2L10 2.75Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function App() {
  const dials = useDialKit("Agua", {
    accent: { type: "color", default: "#0f6fff" },
    theme: { type: "select", options: ["light", "dark"], default: "light" },
  });

  const [view, setView] = useState<"gallery" | "finance" | "components" | "about">("finance");
  const [syncing, setSyncing] = useState(false);
  const [selectedRow, setSelectedRow] = useState("oracle");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [filterPopoverOpen, setFilterPopoverOpen] = useState(false);
  const [onlySynced, setOnlySynced] = useState(true);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [popoverSort, setPopoverSort] = useState<"recent" | "name" | "status">("recent");
  const [confirmPending, setConfirmPending] = useState(false);
  const [sampleName, setSampleName] = useState("Sigil Workspace");
  const [sampleNotes, setSampleNotes] = useState("");
  const [sampleRole, setSampleRole] = useState<"owner" | "editor" | "viewer">("editor");
  const [autoSync, setAutoSync] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.aguaTheme = dials.theme === "dark" ? "dark" : "light";
    if (dials.accent.toLowerCase() !== "#0f6fff") {
      root.style.setProperty("--agua-accent", dials.accent);
    } else {
      root.style.removeProperty("--agua-accent");
    }
  }, [dials.accent, dials.theme]);

  function triggerSync() {
    setSyncing(true);
    window.setTimeout(() => setSyncing(false), 1100);
  }

  function runSimulatedConfirm(close: () => void) {
    setConfirmPending(true);
    window.setTimeout(() => {
      setConfirmPending(false);
      close();
    }, 850);
  }

  return (
    <div className="showcase-canvas">
      <nav className="app-nav" aria-label="Agua views">
        <div className="app-nav-brand">
          <span className="app-nav-name">Agua</span>
          <span className="app-nav-tag">ABC Oracle · Base UI · P3</span>
        </div>

        <div className="app-nav-tabs">
          {(
            [
              { id: "about", text: label("About") },
              { id: "gallery", text: label("Gallery") },
              { id: "finance", text: label("Finance") },
              { id: "components", text: label("Components") },
            ] as const
          ).map((tab) => (
            <Button
              key={tab.id}
              kind="option"
              size="sm"
              variant={view === tab.id ? "solid" : "ghost"}
              selected={view === tab.id}
              label={tab.text}
              onPress={() => setView(tab.id)}
            />
          ))}
        </div>
      </nav>

      {view === "about" ? <AboutPage /> : null}
      {view === "gallery" ? <GalleryApp /> : null}
      {view === "finance" ? <FinanceApp /> : null}

      {view === "components" ? (
        <main className="showcase-shell">
          <header className="showcase-header">
            <div className="showcase-wordmark">
              <h1 className="showcase-title">Components</h1>
              <p className="showcase-subtitle">
                Buttons, list items, modals, and text fields on Base UI with ABC Oracle, +8px scale, and a 4-type UX copy layer.
              </p>
            </div>
          </header>

          <section className="showcase-section">
            <div className="showcase-section-head">
              <h2 className="showcase-section-title">Buttons</h2>
              <span className="showcase-section-meta">40px / 44px / 48px · Command (sync &amp; async)</span>
            </div>

            <div className="showcase-panel">
              {(["lg", "md", "sm"] as const).map((size) => {
                const px = size === "lg" ? "48px" : size === "md" ? "44px" : "40px";
                return (
                  <div key={size} className="showcase-labeled-row">
                    <span className="showcase-row-label">{`${size} · ${px}`}</span>
                    <div className="showcase-row">
                      <Button
                        kind="label"
                        size={size}
                        variant="solid"
                        intent="accent"
                        leadingIcon={<PlusIcon />}
                        command={createDoc}
                        onPress={() => setDetailsOpen(true)}
                      />
                      <Button
                        kind="label"
                        size={size}
                        variant="glass"
                        command={exportDoc}
                        onPress={() => setDetailsOpen(true)}
                      />
                      <Button
                        kind="label"
                        size={size}
                        variant="ghost"
                        command={archiveDoc}
                        onPress={() => setArchiveOpen(true)}
                      />
                      <Button
                        kind="icon"
                        size={size}
                        variant="glass"
                        command={command("Inspect glass tokens")}
                        icon={<SparkIcon />}
                        onPress={() => setDetailsOpen(true)}
                      />
                    </div>
                  </div>
                );
              })}

              <div className="showcase-labeled-row">
                <span className="showcase-row-label">states</span>
                <div className="showcase-row">
                  <Button
                    kind="label"
                    size="md"
                    variant="solid"
                    intent="neutral"
                    command={syncSource}
                    loading={syncing}
                    onPress={triggerSync}
                  />
                  <Button
                    kind="label"
                    size="md"
                    variant="solid"
                    intent="positive"
                    command={command("Publish doc", "Publishing doc")}
                    onPress={() => setDetailsOpen(true)}
                  />
                  <Button
                    kind="label"
                    size="md"
                    variant="glass"
                    intent="positive"
                    command={command("Verify source", "Verifying source")}
                    onPress={triggerSync}
                  />
                  <Button
                    kind="label"
                    size="md"
                    variant="glass"
                    intent="destructive"
                    leadingIcon={<TrashIcon />}
                    command={deleteWorkspace}
                    onPress={() => setDeleteOpen(true)}
                  />
                  <Button
                    kind="label"
                    size="md"
                    variant="solid"
                    intent="destructive"
                    command={deleteWorkspace}
                    onPress={() => setDeleteOpen(true)}
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="showcase-section">
            <div className="showcase-section-head">
              <h2 className="showcase-section-title">List items</h2>
              <span className="showcase-section-meta">58px rows · typed action, link, static &amp; trailing slots</span>
            </div>

            <List surface="glass" aria-label={label("Workspace settings")}>
              <ListItem
                kind="action"
                selected={selectedRow === "oracle"}
                leading={{ kind: "monogram", text: "AO" }}
                title={label("Typography scale")}
                subtitle={label("ABC Oracle · 16px body · 44px default controls")}
                trailing={{ kind: "badge", label: label("Active"), intent: "positive" }}
                onPress={() => {
                  setSelectedRow("oracle");
                  setDetailsOpen(true);
                }}
              />
              <ListItem
                kind="action"
                selected={selectedRow === "sync"}
                leading={{ kind: "icon", icon: <LayersIcon /> }}
                title={syncSource}
                subtitle={label("Triggers the async Command progress substate above")}
                trailing={{ kind: "shortcut", keys: ["⌘", "R"] }}
                onPress={() => {
                  setSelectedRow("sync");
                  triggerSync();
                }}
              />
              <ListItem
                kind="action"
                selected={selectedRow === "archive"}
                leading={{ kind: "icon", icon: <SparkIcon /> }}
                title={archiveDoc}
                subtitle={label("Opens a reversible ConfirmModal derived from the lexicon")}
                trailing={{ kind: "chevron" }}
                onPress={() => {
                  setSelectedRow("archive");
                  setArchiveOpen(true);
                }}
              />
              <ListItem
                kind="action"
                selected={selectedRow === "delete"}
                leading={{ kind: "icon", icon: <TrashIcon /> }}
                title={deleteWorkspace}
                subtitle={label("Destructive ConfirmModal — consequence required by TypeScript")}
                trailing={{ kind: "badge", label: label("Permanent"), intent: "destructive" }}
                onPress={() => {
                  setSelectedRow("delete");
                  setDeleteOpen(true);
                }}
              />
              <ListItem
                kind="link"
                href="https://base-ui.com"
                external
                leading={{ kind: "monogram", text: "BU" }}
                title={label("Base UI primitives")}
                subtitle={label("Headless dialog, button, field, and tooltip underneath")}
              />
              <ListItem
                kind="static"
                leading={{ kind: "monogram", text: "TS" }}
                title={label("Compile-time copy guards")}
                subtitle={label("4 copy types: Command, Label, Prose, Data")}
                trailing={{ kind: "meta", text: data("strict") }}
              />
            </List>
          </section>

          <section className="showcase-section">
            <div className="showcase-section-head">
              <h2 className="showcase-section-title">Form controls &amp; toast</h2>
              <span className="showcase-section-meta">TextField · Textarea · Select · Switch · Toast</span>
            </div>

            <div className="showcase-panel">
              <TextField
                label={label("Workspace name")}
                value={sampleName}
                onChange={setSampleName}
                placeholder={data("Sigil Workspace")}
                hint={label("Shown in invites and shared docs")}
              />
              <Select
                label={label("Default role")}
                value={sampleRole}
                onChange={setSampleRole}
                options={[
                  { value: "owner", label: label("Owner"), description: label("Full workspace and billing access") },
                  { value: "editor", label: label("Editor"), description: label("Create and edit docs") },
                  { value: "viewer", label: label("Viewer"), description: label("Read and comment only") },
                ]}
              />
              <Textarea
                label={label("Notes")}
                value={sampleNotes}
                onChange={setSampleNotes}
                placeholder={label("Optional context for collaborators")}
              />
              <Switch
                label={label("Auto-sync connected sources")}
                description={label("Refresh linked context before every cast")}
                checked={autoSync}
                onChange={setAutoSync}
              />
              <div className="showcase-row">
                <Button
                  kind="label"
                  size="sm"
                  variant="glass"
                  command={command("Show toast")}
                  onPress={() =>
                    showToast({
                      title: label("Link copied"),
                      description: label("Ready to paste anywhere"),
                    })
                  }
                />
              </div>
            </div>
          </section>

          <section className="showcase-section">
            <div className="showcase-section-head">
              <h2 className="showcase-section-title">Popovers</h2>
              <span className="showcase-section-meta">20px radius · Base UI Popover · no × · click outside or Esc</span>
            </div>

            <div className="showcase-panel">
              <div className="showcase-row">
                <Popover
                  open={filterPopoverOpen}
                  onOpenChange={setFilterPopoverOpen}
                  align="start"
                  trigger={
                    <Button
                      kind="label"
                      variant="glass"
                      leadingIcon={<LayersIcon />}
                      command={command("Filter view")}
                    />
                  }
                  title={label("View filters")}
                  description={prose("Adjust which workspace sources appear in the active list.")}
                  body={
                    <>
                      <Switch
                        label={label("Synced sources only")}
                        checked={onlySynced}
                        onChange={setOnlySynced}
                      />
                      <Switch
                        label={label("Include archived docs")}
                        checked={includeArchived}
                        onChange={setIncludeArchived}
                      />
                    </>
                  }
                  footer={{
                    secondary: {
                      command: command("Reset"),
                      onPress: () => {
                        setOnlySynced(true);
                        setIncludeArchived(false);
                      },
                    },
                    primary: {
                      command: command("Apply"),
                      intent: "accent",
                      onPress: () => setFilterPopoverOpen(false),
                    },
                  }}
                />

                <Popover
                  size="sm"
                  align="start"
                  padding="compact"
                  trigger={
                    <Button
                      kind="label"
                      variant="glass"
                      command={command("Sort order")}
                    />
                  }
                  body={
                    <List surface="plain" aria-label={label("Sort order")}>
                      {(
                        [
                          { id: "recent", title: "Last updated" },
                          { id: "name", title: "Name" },
                          { id: "status", title: "Sync status" },
                        ] as const
                      ).map((opt) => (
                        <ListItem
                          key={opt.id}
                          kind="action"
                          selected={popoverSort === opt.id}
                          title={label(opt.title)}
                          trailing={{ kind: "check", intent: "accent" }}
                          onPress={() => setPopoverSort(opt.id)}
                        />
                      ))}
                    </List>
                  }
                />

                <Popover
                  size="sm"
                  align="start"
                  trigger={
                    <Button
                      kind="icon"
                      variant="glass"
                      command={command("Inspect popover rules")}
                      icon={<SparkIcon />}
                    />
                  }
                  title={label("No close buttons")}
                  description={prose(
                    "Popovers omit close buttons by design and dismiss cleanly when you click outside or press Esc.",
                  )}
                />
              </div>
            </div>
          </section>

          <section className="showcase-section">
            <div className="showcase-section-head">
              <h2 className="showcase-section-title">Modals</h2>
              <span className="showcase-section-meta">28px radius · Base UI Dialog · no × · no Close button</span>
            </div>

            <div className="showcase-panel">
              <div className="showcase-row">
                <Button
                  kind="label"
                  variant="glass"
                  command={command("Open structured modal")}
                  onPress={() => setDetailsOpen(true)}
                />
                <Button
                  kind="label"
                  variant="glass"
                  command={archiveDoc}
                  onPress={() => setArchiveOpen(true)}
                />
                <Button
                  kind="label"
                  variant="solid"
                  intent="destructive"
                  command={deleteWorkspace}
                  onPress={() => setDeleteOpen(true)}
                />
              </div>
            </div>
          </section>

          <section className="showcase-section">
            <div className="showcase-section-head">
              <h2 className="showcase-section-title">Typography</h2>
              <span className="showcase-section-meta">6-size ramp · 16px base · 12px floor</span>
            </div>

            <div className="showcase-panel">
              {AGUA_TYPE_STEPS.map((step) => (
                <div key={step} className="showcase-labeled-row">
                  <span className="showcase-row-label">
                    {step} · {AGUA_TYPE_PX[step]}px
                  </span>
                  <span
                    className="showcase-type-sample"
                    style={{ fontSize: AGUA_TYPE_VAR[step] }}
                  >
                    ABC Oracle — {`--agua-text-${step}`}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="showcase-section">
            <div className="showcase-section-head">
              <h2 className="showcase-section-title">Elevation</h2>
              <span className="showcase-section-meta">Lush multi-stop ambient shadows · sm / md / lg</span>
            </div>

            <div className="showcase-shadow-grid">
              {(["sm", "md", "lg"] as const).map((level) => (
                <div
                  key={level}
                  className={`showcase-shadow-tile agua-shadow-${level}`}
                >
                  <span className="showcase-shadow-name">{level}</span>
                  <code className="showcase-shadow-token">{`--agua-shadow-${level}`}</code>
                </div>
              ))}
            </div>
          </section>
        </main>
      ) : null}

      <ConfirmModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        action={deleteWorkspace}
        consequence={prose(
          "Every doc, comment, and connected source in this workspace will be permanently removed.",
        )}
        reversibility="permanent"
        pending={confirmPending}
        onConfirm={() => runSimulatedConfirm(() => setDeleteOpen(false))}
      />

      <ConfirmModal
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        action={archiveDoc}
        consequence={prose(
          "Archived docs leave the main list and can be restored at any time.",
        )}
        pending={confirmPending}
        onConfirm={() => runSimulatedConfirm(() => setArchiveOpen(false))}
      />

      <Modal
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        size="md"
        title={label("Agua design space")}
        description={prose(
          "Public components omit className and raw string props. Every surface, size, and copy role is a closed union.",
        )}
        body={
          <List surface="plain">
            <ListItem
              kind="static"
              title={label("Button scale")}
              subtitle={label("40px sm · 44px md · 48px lg with 12–16px radii")}
              trailing={{ kind: "meta", text: data("+8px vs shadcn") }}
            />
            <ListItem
              kind="static"
              title={label("Copy system")}
              subtitle={label("Command (sync/async) · Label · Prose · Data")}
              trailing={{ kind: "badge", label: label("4 types"), intent: "accent" }}
            />
          </List>
        }
        footer={{
          secondary: {
            command: command("Cancel"),
            onPress: () => setDetailsOpen(false),
          },
          primary: {
            command: command("Done"),
            intent: "accent",
            onPress: () => setDetailsOpen(false),
          },
        }}
      />

      <AguaToaster />
      <DialRoot position="top-right" defaultOpen />
    </div>
  );
}
