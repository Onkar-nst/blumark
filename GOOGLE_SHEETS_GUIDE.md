# Managing Products & Categories via Google Sheets

This site reads all **Categories**, **Products**, **Specs**, **Features**, **Google Drive Images**, and **Brochure PDF links** from a single Google Sheet (with 2 tabs: `Categories` and `Products`).

When `GOOGLE_SHEET_URL` is not set yet, the site automatically uses the built-in default catalog.

---

## 1. Client Setup (One-time)

1. Create a new **Google Sheet**.
2. `File → Import → Upload` the file `sheet-templates/Blumark-Website-Catalog.xlsx` and choose **Replace spreadsheet**.
   This creates all three tabs at once: `Categories`, `Products` and `How to edit`.
   (The same data is also in `sheet-templates/Categories.csv` and `sheet-templates/Products.csv` if you prefer to import tab by tab.)
3. Check the tabs are named exactly `Categories` and `Products`. The website ignores any other tab.
4. **Share the Google Sheet** (`Share` button at top right):
   - Under **General access**, set to **Anyone with the link → Viewer**.
5. **For images & brochure PDFs in Google Drive**:
   - Upload images or PDFs into a Google Drive folder.
   - Set **General access** on the folder (or files) to **Anyone with the link → Viewer**.
   - Copy the normal Google Drive link (e.g. `https://drive.google.com/file/d/.../view?usp=sharing`) and paste it directly into the Sheet — the website converts Drive links automatically.

---

### Model switcher on product pages
The `model_group` column in the `Products` tab decides which products appear together under **Choose model**:

- **Same word** (e.g. `forklift-blue`) in the same category: those products are shown together.
- **Blank**: that product has no **Choose model** row.
- **New group**: type the same new word in 2 or more products. A group with only one product shows no row.

The group word is never shown on the website. The button text is the product's `model` column, so fill that in too.
The buttons follow the row order in the `Products` tab. If `model_group` is blank for *every* product, the site uses
its built-in rule instead (BLU-FE models up to 35 together, above 35 together, other categories all together).

### Hand Pallet Truck card
On the Products page, rows with `model_group` = `pallet-hand` appear as **one** card called "Hand Pallet Truck", with
capacity and fork length shown from the smallest value to the largest. Each model keeps its own page and
**Choose model** buttons.

### Preview the sheet locally before uploading
Set `GOOGLE_SHEET_LOCAL_DIR` to a folder containing `Categories.csv` and `Products.csv`
(for example `GOOGLE_SHEET_LOCAL_DIR=./sheet-templates npx next dev`). The site then reads those files instead of Google.
Use this only on your machine — never set it in Vercel.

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
| `description` | No | Paragraph shown at the top of the category on `/products`. |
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
| `model_group` | No | Products with the same word are shown together under **Choose model**. Blank = no **Choose model** row. |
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
