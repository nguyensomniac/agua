import { useState } from "react";
import {
  Button,
  ConfirmModal,
  createLexicon,
  data,
  label,
  List,
  ListItem,
  Modal,
  Pressable,
  prose,
} from "../agua";

const galleryLexicon = createLexicon({
  nouns: {
    photo: { singular: "photo", plural: "photos", article: "a", countable: true },
    album: { singular: "album", plural: "albums", article: "an", countable: true },
  },
  verbs: {
    import: { base: "import", gerund: "importing", past: "imported", danger: "safe", objects: ["photo"] },
    export: { base: "export", gerund: "exporting", past: "exported", danger: "safe", objects: ["photo", "album"] },
    delete: { base: "delete", gerund: "deleting", past: "deleted", danger: "destructive", objects: ["photo"] },
  },
});

const importPhoto = galleryLexicon.action("import", "photo");
const exportAlbum = galleryLexicon.action("export", "album");
const exportPhoto = galleryLexicon.action("export", "photo");
const deletePhoto = galleryLexicon.action("delete", "photo");

type PhotoCategory = "all" | "favorites" | "architecture" | "35mm";

type GalleryPhoto = {
  id: string;
  title: string;
  location: string;
  camera: string;
  settings: string;
  date: string;
  category: Exclude<PhotoCategory, "all" | "favorites">;
  favorite: boolean;
  palette: [string, string, string];
  shape: "sun" | "arch" | "horizon" | "window" | "prism" | "dune";
};

const INITIAL_PHOTOS: readonly GalleryPhoto[] = [
  {
    id: "kyoto-mist",
    title: "Kamo River Mist",
    location: "Kyoto",
    camera: "Leica Q3",
    settings: "28mm · f/2.8 · 1/500s",
    date: "Nov 18",
    category: "35mm",
    favorite: true,
    palette: ["#dce9f5", "#93c5fd", "#2563eb"],
    shape: "horizon",
  },
  {
    id: "naoshima-concrete",
    title: "Chichu Aperture",
    location: "Naoshima",
    camera: "Contax G2",
    settings: "45mm · f/4 · Portra 400",
    date: "Nov 14",
    category: "architecture",
    favorite: true,
    palette: ["#f2f0eb", "#c7c2b8", "#3b3a36"],
    shape: "arch",
  },
  {
    id: "pacific-dusk",
    title: "Marin Headlands",
    location: "California",
    camera: "Leica Q3",
    settings: "28mm · f/5.6 · 1/1000s",
    date: "Nov 09",
    category: "35mm",
    favorite: false,
    palette: ["#fde6d2", "#fb923c", "#dc2626"],
    shape: "sun",
  },
  {
    id: "glass-pavilion",
    title: "Pavilion Refraction",
    location: "Basel",
    camera: "Hasselblad X2D",
    settings: "55mm · f/2.5 · 1/250s",
    date: "Oct 29",
    category: "architecture",
    favorite: true,
    palette: ["#d1fae5", "#34d399", "#047857"],
    shape: "prism",
  },
  {
    id: "tokyo-shadow",
    title: "Aoyama Facade",
    location: "Tokyo",
    camera: "Ricoh GR III",
    settings: "28mm · f/8 · 1/320s",
    date: "Oct 21",
    category: "architecture",
    favorite: false,
    palette: ["#e5e7eb", "#94a3b8", "#1e293b"],
    shape: "window",
  },
  {
    id: "white-sands",
    title: "Alkali Ridge",
    location: "New Mexico",
    camera: "Mamiya 7",
    settings: "65mm · f/11 · Gold 200",
    date: "Oct 12",
    category: "35mm",
    favorite: false,
    palette: ["#fef3c7", "#e7c9a9", "#9a7b5c"],
    shape: "dune",
  },
];

function PhotoArtwork({ photo }: { photo: GalleryPhoto }) {
  const [c1, c2, c3] = photo.palette;
  return (
    <svg
      className="gallery-art"
      viewBox="0 0 400 500"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`bg-${photo.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c1} />
          <stop offset="58%" stopColor={c2} />
          <stop offset="100%" stopColor={c3} />
        </linearGradient>
      </defs>
      <rect width="400" height="500" fill={`url(#bg-${photo.id})`} />
      {photo.shape === "horizon" ? (
        <>
          <rect y="310" width="400" height="190" fill={c3} fillOpacity="0.28" />
          <circle cx="290" cy="145" r="54" fill="#ffffff" fillOpacity="0.58" />
        </>
      ) : null}
      {photo.shape === "arch" ? (
        <>
          <path
            d="M80 500V220C80 153.7 133.7 100 200 100C266.3 100 320 153.7 320 220V500H80Z"
            fill="#ffffff"
            fillOpacity="0.34"
          />
          <rect x="132" y="210" width="136" height="290" fill={c3} fillOpacity="0.24" />
        </>
      ) : null}
      {photo.shape === "sun" ? (
        <>
          <circle cx="200" cy="215" r="88" fill="#ffffff" fillOpacity="0.45" />
          <path d="M0 360Q180 310 400 355V500H0Z" fill={c3} fillOpacity="0.38" />
        </>
      ) : null}
      {photo.shape === "prism" ? (
        <>
          <polygon points="200,75 340,390 60,390" fill="#ffffff" fillOpacity="0.30" />
          <polygon points="200,140 295,365 105,365" fill={c3} fillOpacity="0.22" />
        </>
      ) : null}
      {photo.shape === "window" ? (
        <>
          <rect x="56" y="72" width="128" height="168" rx="4" fill="#ffffff" fillOpacity="0.42" />
          <rect x="216" y="72" width="128" height="168" rx="4" fill="#ffffff" fillOpacity="0.24" />
          <rect x="56" y="264" width="128" height="168" rx="4" fill="#ffffff" fillOpacity="0.20" />
          <rect x="216" y="264" width="128" height="168" rx="4" fill={c3} fillOpacity="0.30" />
        </>
      ) : null}
      {photo.shape === "dune" ? (
        <>
          <path d="M0 295Q140 225 400 305V500H0Z" fill="#ffffff" fillOpacity="0.36" />
          <path d="M0 385Q240 315 400 380V500H0Z" fill={c3} fillOpacity="0.30" />
        </>
      ) : null}
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none">
      <path d="M10 4.5V15.5M4.5 10H15.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function GalleryApp() {
  const [photos, setPhotos] = useState<readonly GalleryPhoto[]>(INITIAL_PHOTOS);
  const [filter, setFilter] = useState<PhotoCategory>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const selectedPhoto = photos.find((p) => p.id === selectedId) ?? null;

  const visiblePhotos = photos.filter((photo) => {
    if (filter === "all") return true;
    if (filter === "favorites") return photo.favorite;
    return photo.category === filter;
  });

  function handleExportAlbum() {
    setExporting(true);
    window.setTimeout(() => setExporting(false), 950);
  }

  function handleDeleteSelected() {
    if (!selectedPhoto) return;
    setPhotos((prev) => prev.filter((p) => p.id !== selectedPhoto.id));
    setConfirmDeleteOpen(false);
    setSelectedId(null);
  }

  return (
    <div className="demo-shell">
      <header className="demo-header">
        <div className="demo-header-copy">
          <span className="demo-eyebrow">Loom · Display P3</span>
          <h1 className="demo-title">Camera Roll</h1>
        </div>

        <div className="demo-actions">
          <Button
            kind="label"
            size="md"
            variant="glass"
            command={exportAlbum}
            loading={exporting}
            onPress={handleExportAlbum}
          />
          <Button
            kind="label"
            size="md"
            variant="solid"
            intent="accent"
            leadingIcon={<PlusIcon />}
            command={importPhoto}
            onPress={() => setSelectedId(photos[0]?.id ?? null)}
          />
        </div>
      </header>

      <div className="gallery-filters">
        {(
          [
            { id: "all", text: label("All frames") },
            { id: "favorites", text: label("Favorites") },
            { id: "architecture", text: label("Architecture") },
            { id: "35mm", text: data("35mm") },
          ] as const
        ).map((item) => (
          <Button
            key={item.id}
            kind="option"
            size="sm"
            selected={filter === item.id}
            label={item.text}
            onPress={() => setFilter(item.id)}
          />
        ))}
      </div>

      <section className="demo-section">
        <div className="gallery-grid">
          {visiblePhotos.map((photo) => (
            <div key={photo.id} className="gallery-tile">
              <Pressable
                fullWidth
                aria-label={label(photo.title)}
                onPress={() => setSelectedId(photo.id)}
              >
                <PhotoArtwork photo={photo} />
                <div className="gallery-tile-footer">
                  <span className="gallery-tile-title">{photo.title}</span>
                  <span className="gallery-tile-meta">{photo.date}</span>
                </div>
              </Pressable>
            </div>
          ))}
        </div>
      </section>

      <section className="demo-section">
        <div className="demo-section-head">
          <h2 className="demo-section-title">Curated rolls</h2>
          <span className="demo-section-meta">Shared albums</span>
        </div>

        <List surface="glass" aria-label={label("Curated rolls")}>
          <ListItem
            kind="action"
            leading={{ kind: "monogram", text: "KY" }}
            title={label("Kyoto & Naoshima")}
            subtitle={label("24 frames · Leica Q3 & Contax G2")}
            trailing={{ kind: "badge", label: label("Synced"), intent: "positive" }}
            onPress={() => setFilter("all")}
          />
          <ListItem
            kind="action"
            leading={{ kind: "monogram", text: "CL" }}
            title={label("Concrete & Light")}
            subtitle={label("14 frames · Architectural studies")}
            trailing={{ kind: "chevron" }}
            onPress={() => setFilter("architecture")}
          />
          <ListItem
            kind="action"
            leading={{ kind: "monogram", text: "P4" }}
            title={label("Portra 400 Roll #19")}
            subtitle={label("36 frames · Lab scans in Display P3")}
            trailing={{ kind: "meta", text: data("Oct 2026") }}
            onPress={() => setFilter("35mm")}
          />
        </List>
      </section>

      <Modal
        open={selectedPhoto !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
        size="md"
        title={label(selectedPhoto?.title ?? "Photo")}
        description={prose(
          selectedPhoto
            ? `${selectedPhoto.location} · ${selectedPhoto.camera} · ${selectedPhoto.settings}.`
            : "Frame details.",
        )}
        body={
          selectedPhoto ? (
            <>
              <div className="gallery-modal-frame">
                <PhotoArtwork photo={selectedPhoto} />
              </div>
              <List surface="plain">
                <ListItem
                  kind="static"
                  title={label("Color profile")}
                  subtitle={label("Display P3 · 16-bit lossless")}
                  trailing={{ kind: "badge", label: data("RAW"), intent: "accent" }}
                />
                <ListItem
                  kind="static"
                  title={label("Captured")}
                  subtitle={data(`${selectedPhoto.date}, 2026 · ${selectedPhoto.location}`)}
                />
              </List>
            </>
          ) : null
        }
        footer={{
          secondary: {
            command: deletePhoto,
            onPress: () => setConfirmDeleteOpen(true),
          },
          primary: {
            command: exportPhoto,
            intent: "accent",
            onPress: () => setSelectedId(null),
          },
        }}
      />

      <ConfirmModal
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        action={deletePhoto}
        consequence={prose(
          "This frame will be removed from your Camera Roll and all shared albums.",
        )}
        reversibility="permanent"
        onConfirm={handleDeleteSelected}
      />
    </div>
  );
}
