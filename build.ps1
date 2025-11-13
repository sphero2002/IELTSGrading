# IELTS Grading System - Docker Build Script
# This script builds all Docker images for the IELTS Grading System

param(
    [string]$Tag = "latest",
    [string]$Registry = "103.162.21.46:15000",
    [switch]$NoCache = $false,
    [switch]$Verbose = $false
)

# Set error action preference
$ErrorActionPreference = "Stop"

# Colors for output
$Green = "Green"
$Red = "Red"
$Yellow = "Yellow"
$Blue = "Blue"

function Write-ColorOutput {
    param([string]$Message, [string]$Color = "White")
    Write-Host $Message -ForegroundColor $Color
}

function Write-Step {
    param([string]$Message)
    Write-ColorOutput "[STEP] $Message" $Blue
}

function Write-Success {
    param([string]$Message)
    Write-ColorOutput "[OK] $Message" $Green
}

function Write-Error-Custom {
    param([string]$Message)
    Write-ColorOutput "[ERROR] $Message" $Red
}

function Write-Warning {
    param([string]$Message)
    Write-ColorOutput "[WARNING] $Message" $Yellow
}

# Check if Docker is running
function Test-DockerRunning {
    try {
        docker version | Out-Null
        return $true
    }
    catch {
        return $false
    }
}

# Build Docker image
function Build-DockerImage {
    param(
        [string]$ImageName,
        [string]$Context,
        [string]$Dockerfile,
        [string]$FullTag
    )
    
    Write-Step "Building $ImageName..."
    
    $buildArgs = @(
        "build",
        "-t", $FullTag,
        "-f", $Dockerfile,
        $Context
    )
    
    if ($NoCache) {
        $buildArgs += "--no-cache"
    }
    
    # Always show progress for better visibility
    if ($Verbose) {
        $buildArgs += "--progress=plain"
    } else {
        $buildArgs += "--progress=auto"
    }
    
    try {
        # Execute docker build - output will stream directly to console
        Write-Host ""
        & docker @buildArgs
        $exitCode = $LASTEXITCODE
        Write-Host ""
        
        if ($exitCode -eq 0) {
            Write-Success "Successfully built $ImageName"
            return $true
        } else {
            Write-Error-Custom "Failed to build $ImageName (exit code: $exitCode)"
            return $false
        }
    }
    catch {
        $errorMessage = $_.Exception.Message
        $errorText = "Error building " + $ImageName + ": " + $errorMessage
        Write-Error-Custom $errorText
        return $false
    }
}

# Main execution
try {
    Write-ColorOutput "IELTS Grading System - Docker Build Script" $Blue
    Write-ColorOutput "==========================================" $Blue
    Write-Host ""
    
    # Check Docker
    Write-Step "Checking Docker installation..."
    if (-not (Test-DockerRunning)) {
        Write-Error-Custom "Docker is not running or not installed. Please start Docker and try again."
        exit 1
    }
    Write-Success "Docker is running"
    
    # Define images to build
    $images = @(
        @{
            Name = "ielts-frontend"
            Context = "./FE"
            Dockerfile = "./FE/Dockerfile"
            Tag = "$Registry/ielts-frontend:$Tag"
        },
        @{
            Name = "ielts-api"
            Context = "."
            Dockerfile = "./IELTSGrading.API.Demo/Dockerfile"
            Tag = "$Registry/ielts-api:$Tag"
        }
    )
    
    Write-Host ""
    Write-Step "Build Configuration:"
    Write-Host "  Registry: $Registry"
    Write-Host "  Tag: $Tag"
    Write-Host "  No Cache: $NoCache"
    Write-Host "  Verbose: $Verbose"
    Write-Host ""
    
    $successCount = 0
    $totalCount = $images.Count
    
    # Build each image
    foreach ($image in $images) {
        Write-Host ""
        if (Build-DockerImage -ImageName $image.Name -Context $image.Context -Dockerfile $image.Dockerfile -FullTag $image.Tag) {
            $successCount++
        }
    }
    
    Write-Host ""
    Write-ColorOutput "Build Summary:" $Blue
    Write-ColorOutput "==============" $Blue
    
    if ($successCount -eq $totalCount) {
        Write-Success "All $totalCount images built successfully!"
        Write-Host ""
        Write-ColorOutput "Built images:" $Green
        foreach ($image in $images) {
            Write-Host "  - $($image.Tag)"
        }
        Write-Host ""
        Write-ColorOutput "Next steps:" $Yellow
        Write-Host "  1. Run './push.ps1' to push images to registry"
        Write-Host "  2. Or run './push.ps1 -Tag $Tag' to push with specific tag"
        exit 0
    } else {
        $failedCount = $totalCount - $successCount
        $errorText = "$failedCount out of $totalCount images failed to build"
        Write-Error-Custom $errorText
        exit 1
    }
}
catch {
    $errorMessage = $_.Exception.Message
    $errorText = "Unexpected error occurred: " + $errorMessage
    Write-Error-Custom $errorText
    exit 1
}
