# PowerShell script to deploy Firestore rules

Write-Host "==================================" -ForegroundColor Cyan
Write-Host "Firebase Firestore Rules Deployment" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""

# Check if Firebase CLI is installed
Write-Host "Checking for Firebase CLI..." -ForegroundColor Yellow
$firebaseInstalled = Get-Command firebase -ErrorAction SilentlyContinue

if (-not $firebaseInstalled) {
    Write-Host "Firebase CLI is not installed." -ForegroundColor Red
    Write-Host "Installing Firebase CLI globally..." -ForegroundColor Yellow
    npm install -g firebase-tools
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to install Firebase CLI. Please install manually:" -ForegroundColor Red
        Write-Host "npm install -g firebase-tools" -ForegroundColor White
        exit 1
    }
    Write-Host "Firebase CLI installed successfully!" -ForegroundColor Green
}
else {
    Write-Host "Firebase CLI is already installed." -ForegroundColor Green
}

Write-Host ""
Write-Host "Logging in to Firebase..." -ForegroundColor Yellow
firebase login

if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to login to Firebase." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Deploying Firestore rules..." -ForegroundColor Yellow
firebase deploy --only firestore:rules --project sit313-e7fa4

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "==================================" -ForegroundColor Green
    Write-Host "✓ Firestore rules deployed successfully!" -ForegroundColor Green
    Write-Host "==================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "You can now create articles and questions in your app!" -ForegroundColor Cyan
}
else {
    Write-Host ""
    Write-Host "Failed to deploy Firestore rules." -ForegroundColor Red
    Write-Host "Please check the error messages above." -ForegroundColor Red
}
