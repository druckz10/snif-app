---
description: How to connect this local project to GitHub and deploy
---

# Connect Local Project to GitHub

Follow these steps to upload your code to GitHub and trigger a Vercel deployment.

## 1. Create a Repository on GitHub
1.  Go to [github.com/new](https://github.com/new).
2.  Enter a name for your repository (e.g., `snif-app`).
3.  **Important:** Do NOT check "Initialize with README", "Add .gitignore", or "Add license". Create an empty repository.
4.  Click **Create repository**.

## 2. Initialize Git Locally
Run the following commands in your terminal (make sure you are in the `snif-app` folder):

```powershell
# Initialize a new git repository
git init

# Add all files to staging
git add .

# Commit the files
git commit -m "Initial commit with Max Weekly Peulot feature"
```

## 3. Connect to GitHub
Copy the URL of the repository you just created (e.g., `https://github.com/YOUR_USERNAME/snif-app.git`).
Then run:

```powershell
# Replace URL with your actual repository URL
git remote add origin https://github.com/YOUR_USERNAME/snif-app.git

# Rename the branch to main
git branch -M main

# Push your code to GitHub
git push -u origin main
```

## 4. Vercel Deployment
Once the code is on GitHub:
1.  If your Vercel project is already connected to this repo, it will automatically redeploy.
2.  If not, go to Vercel dashboard, click "Add New...", select "Project", and import your new GitHub repository.
