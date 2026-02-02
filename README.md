# Lucky Cup 🎂

A personalized birthday tournament application for Lucas ("Lucas se nos hace mayor"), now rebranded as **Lucky Cup**.

## 🚀 One-Step Setup (Docker)

### 1. Build & Run
Since we are using Docker to bypass local Node.js issues:

```bash
docker build -t luckycup:latest .
docker run -p 3005:8080 luckycup:latest
```

Access the app at: **http://localhost:3005**

### 2. Login Credentials
- **User**: `bolita`
- **Pass**: `lucas30`

---

## 2. Deploy to Google Cloud Platform (GCP)
Since `gcloud` isn't in your PATH, use these commands (copy-paste directly to PowerShell):

### Step 1: Login & Set Project
```powershell
& "C:\Users\alfonso.jerez\AppData\Local\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd" auth login
& "C:\Users\alfonso.jerez\AppData\Local\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd" config set project ai-daily-news-483116
```

### Step 2: Deploy to Cloud Run
This builds and deploys your app to the cloud. You will receive a live URL when it finishes.
```powershell
& "C:\Users\alfonso.jerez\AppData\Local\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd" run deploy lucky-cup-service `
  --source . `
  --platform managed `
  --region europe-west1 `
  --allow-unauthenticated
```
*(The backticks ` allow the command to be split across multiple lines in PowerShell)*

### Step 3: Domain Mapping
Once deployed, go to the **[Cloud Run Console](https://console.cloud.google.com/run)**.
1.  Look at the **Left Sidebar** and click **Domain mappings**.
2.  Click **"Add Mapping"** (or "Create domain mapping").
3.  Select your service (`lucky-cup-service`) and add your domain `lucassenoshacemayor.XXX`.
**Run this command once in PowerShell** to fix it permanently:

```powershell
[System.Environment]::SetEnvironmentVariable("Path", $env:Path + ";C:\Users\alfonso.jerez\AppData\Local\Google\Cloud SDK\google-cloud-sdk\bin", [System.EnvironmentVariableTarget]::User)
```

Restart your terminal after running this!

### Deployment
See [GCP Deployment Guide](file:///C:/Users/alfonso.jerez/.gemini/antigravity/brain/be2a11ad-e3f9-4692-99eb-06ddda3bd676/GCP_DEPLOY.md) for full instructions.

### Useful Docker Commands
- **Stop all containers**: `docker stop $(docker ps -a -q)`
- **Remove all containers**: `docker rm $(docker ps -a -q)`
- **Detailed Logs**: `docker logs [container_id]`

## 📁 Project Structure
- `index.html`: Main landing page with tournament schedule.
- `login.html`: Custom login page (bypasses browser basic auth popup).
- `server.js`: Node.js/Express server (handles cookie auth & file serving).
- `images/`: Public assets (including Lucas's logo).
