# GitHub Upload Guide

## Step 1: Create a New GitHub Repository

1. Go to [github.com](https://github.com) and sign in.
2. Click the **+** icon (top right) → **New repository**.
3. Enter repository name: `mesca-egypt-website`
4. Choose **Public** or **Private**.
5. **Do NOT** initialize with README, .gitignore, or license (we already have these files).
6. Click **Create repository**.

## Step 2: Upload the Files

### Option A: GitHub Web Upload (Simplest)

1. On your new repository page, click **uploading an existing file**.
2. Drag and drop all files from this folder into the upload area.
3. Click **Commit changes**.

### Option B: Command Line (Git)

```bash
# Navigate to this folder
cd mesca-egypt-website

# Initialize git
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit - MESCA Egypt website"

# Add remote (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/mesca-egypt-website.git

# Push
git branch -M main
git push -u origin main
```

---

## Step 3: Connect to Netlify

1. Go to [netlify.com](https://netlify.com) and sign in.
2. Click **Add new site** → **Import an existing project**.
3. Select **GitHub** as your Git provider.
4. Authorize Netlify to access your GitHub account.
5. Find and select the `mesca-egypt-website` repository.
6. Configure build settings:
   - **Build command:** leave empty (no build needed)
   - **Publish directory:** `.` (root folder)
7. Click **Deploy site**.

Netlify will automatically deploy the site and provide a URL like `https://mesca-egypt-website-xxx.netlify.app`.

## Step 4: Custom Domain (Optional)

1. In Netlify, go to **Site settings** → **Domain management**.
2. Click **Add custom domain**.
3. Enter your domain (e.g., `mescaegypt.com`).
4. Follow Netlify's DNS instructions to point your domain.

## File Notes

- All website files are preserved exactly as uploaded.
- `netlify.toml` handles clean URL redirects (e.g., `/oes` → `oes.html`).
- No build system is required — this is a pure static HTML site.
