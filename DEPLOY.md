# Deployment Guide

## GitHub Pages (Free Hosting)

### Step 1: Create GitHub Repository
1. Go to github.com and create a new repository
2. Name it `stellar-odyssey` (or any name you prefer)
3. Make it public

### Step 2: Push Your Code
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/stellar-odyssey.git
git push -u origin main
```

### Step 3: Enable GitHub Pages
1. Go to repository Settings
2. Click "Pages" in the sidebar
3. Under "Source", select "main" branch
4. Click Save
5. Your site will be live at: `https://YOUR-USERNAME.github.io/stellar-odyssey/`

---

## Netlify (One-Click Deploy)

1. Go to netlify.com
2. Drag and drop your project folder
3. Get instant live URL

---

## Vercel

1. Go to vercel.com
2. Import from GitHub
3. Deploy automatically

---

## Taking Screenshots for Devpost

1. Open the live site in your browser
2. Visit each of the 4 worlds
3. Take screenshots (use Print Screen or Snipping Tool)
4. Save them in the `screenshots/` folder
5. Upload to Devpost when submitting

### Recommended Screenshots:
1. Nebula world with particles
2. Black hole with accretion disk
3. Crystal cave with glowing crystals
4. Aurora with northern lights

---

## Devpost Submission Checklist

- [ ] Live website URL
- [ ] Project description
- [ ] At least 3 screenshots
- [ ] Technologies used list
- [ ] Source code link (GitHub)
- [ ] Demo video (optional but recommended)
