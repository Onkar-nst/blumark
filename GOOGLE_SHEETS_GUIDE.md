# Managing Products & Categories via Google Sheets

This site reads all **Categories**, **Products**, **Specs**, **Features**, **Google Drive Images**, and **Brochure PDF links** from a single Google Sheet (with 2 tabs: `Categories` and `Products`).

When `GOOGLE_SHEET_URL` is not set yet, the site automatically uses the built-in default catalog.

---

## 1. Client Setup (One-time)

1. Create a new **Google Sheet**.
2. Create two tabs named exactly:
   - `Categories`
   - `Products`
3. Import the starter CSV files from `sheet-templates/` into those two tabs (`File → Import → Upload`):
   - `sheet-templates/Categories.csv` → `Categories` tab
   - `sheet-templates/Products.csv` → `Products` tab
4. **Share the Google Sheet** (`Share` button at top right):
   - Under **General access**, set to **Anyone with the link → Viewer**.
5. **For images & brochure PDFs in Google Drive**:
   - Upload images or PDFs into a Google Drive folder.
   - Set **General access** on the folder (or files) to **Anyone with the link → Viewer**.
   - Copy the normal Google Drive link (e.g. `https://drive.google.com/file/d/.../view?usp=sharing`) and paste it directly into the Sheet — the website converts Drive links automatically.

---

## 2. Connecting the Sheet to Vercel

In **Vercel → Project Settings → Environment Variables**, add:

- `GOOGLE_SHEET_URL` = the full Google Sheet URL (or just the Sheet ID)
- *(Optional)* `REVALIDATE_SECRET` = a secret string if you want to protect the instant-refresh URL

Redeploy once after adding the environment variable.

---

## 3. How Updates Work

- **Automatic refresh:** Changes made in the Google Sheet appear on the live website within **5 minutes**.
- **Instant refresh:** Visit `https://your-domain.com/api/revalidate` (or `/api/revalidate?secret=YOUR_SECRET` if `REVALIDATE_SECRET` is set) to refresh immediately.

---

## 4. Column Reference

### `Categories` tab
| Column | Required | Notes |
| --- | --- | --- |
| `id` | No | URL slug (e.g. `forklifts`). Auto-generated from `name` if blank. |
| `name` | Yes | Full category name shown on headings & filters. |
| `short` | No | Short label for mobile tabs & footer. Defaults to `name`. |
| `tagline` | No | One-line summary shown on the Home page card. |
| `description` | No | Paragraph shown at the top of the category on `/services`. |
| `cover_image` | No | Main category photo (Google Drive link or `/images/...` path). |
| `cutout_image` | No | Category tile image on the Home page (Google Drive link or `/images/...`). |
| `features` | No | One item per line (`Alt+Enter` / `Cmd+Enter` inside the cell). |
| `active` | No | `TRUE` to show, `FALSE` to hide without deleting. |

### `Products` tab
| Column | Required | Notes |
| --- | --- | --- |
| `slug` | No | URL path `/products/<slug>`. Auto-generated from `name` if blank. |
| `category` | Yes | Category `id` or `name` (e.g. `forklifts` or `Forklifts`). |
| `name` | Yes | Product title. |
| `type` | No | Badge label (e.g. `3.0 T · Lithium-ion`). |
| `model` | No | Optional model code (e.g. `BLU-FE30`). |
| `description` | No | Product overview paragraph. |
| `images` | No | One Google Drive link per line. First image is the main PDP image; add optional caption via `URL | Caption`. |
| `photo` | No | `TRUE` for real-world scene photos (fills frame); `FALSE` for white-background cutouts. |
| `highlight_1_label` / `highlight_1_value` | No | First highlight card on the product card & PDP. Auto-filled from specs if blank. |
| `highlight_2_label` / `highlight_2_value` | No | Second highlight card. Auto-filled from specs if blank. |
| `specs` | No | One `Label: Value` pair per line (`Alt+Enter` / `Cmd+Enter`). |
| `features` | No | One bullet point per line (`Alt+Enter` / `Cmd+Enter`). |
| `brochure_url` | No | Optional Google Drive PDF link (shows a **View / Download Brochure** button on the product page). |
| `on_request` | No | `TRUE` to show the "specs shared on request" message. |
| `active` | No | `TRUE` to show, `FALSE` to hide without deleting. |
