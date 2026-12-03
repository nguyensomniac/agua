import fs from "node:fs";
import path from "node:path";

const FONT_FILES = [
  "ABCOracle-Regular.woff2",
  "ABCOracle-Medium.woff2",
  "ABCOracle-Bold.woff2",
];

const outDir = path.resolve(import.meta.dirname, "../public/fonts");

const allPresent = FONT_FILES.every((file) =>
  fs.existsSync(path.join(outDir, file)),
);

if (allPresent) {
  process.exit(0);
}

const baseUrl = process.env.FONTS_BASE_URL?.replace(/\/+$/, "");
const token = process.env.FONTS_TOKEN;

if (!baseUrl) {
  console.log(
    "[agua] Licensed ABC Oracle .woff2 files not present and FONTS_BASE_URL not set; building with local/system fallback.",
  );
  process.exit(0);
}

fs.mkdirSync(outDir, { recursive: true });

const headers = token ? { Authorization: `Bearer ${token}` } : {};

for (const file of FONT_FILES) {
  const dest = path.join(outDir, file);
  if (fs.existsSync(dest)) continue;

  const url = `${baseUrl}/${file}`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(
      `[agua] Failed to fetch font ${file} from ${url}: ${res.status} ${res.statusText}`,
    );
  }
  const bytes = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, bytes);
  console.log(`[agua] Fetched ${file} (${bytes.length} bytes)`);
}
