# IELTS Grading System - Docker Push Script
# This script pushes Docker images to the specified registry

param(
    [string]$Tag = "latest",
    [string]$Registry = "103.162.21.46:15000",
    [switch]$BuildFirst = $false,
    [switch]$Verbose = $false,
    [string[]]$Images = @()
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

# Check if image exists locally
function Test-ImageExists {
    param([string]$ImageTag)
    
    try {
        $result = docker images --format "{{.Repository}}:{{.Tag}}" | Where-Object { $_ -eq $ImageTag }
        return $result -ne $null
    }
    catch {
        return $false
    }
}

# Test registry connectivity
function Test-RegistryConnectivity {
    param([string]$RegistryUrl)
    
    Write-Step "Testing registry connectivity..."
    try {
        # Try to ping the registry
        $response = Test-NetConnection -ComputerName ($RegistryUrl -split ':')[0] -Port ($RegistryUrl -split ':')[1] -WarningAction SilentlyContinue
        if ($response.TcpTestSucceeded) {
            Write-Success "Registry is reachable"
            return $true
        } else {
            Write-Warning "Registry connectivity test failed, but will attempt push anyway"
            return $true  # Continue anyway as some registries may not respond to ping
        }
    }
    catch {
        $err = $_.Exception.Message
        Write-Warning "Could not test registry connectivity: $err"
        return $true  # Continue anyway
    }
}

# Push Docker image
function Push-DockerImage {
    param([string]$ImageTag)
    
    Write-Step "Pushing $ImageTag..."
    
    try {
        if ($Verbose) {
            & docker push $ImageTag
        } else {
            & docker push $ImageTag | Out-Host
        }
        
        if ($LASTEXITCODE -eq 0) {
            Write-Success "Successfully pushed $ImageTag"
            return $true
        } else {
            Write-Error "Failed to push $ImageTag"
            return $false
        }
    }
    catch {
        $err = $_.Exception.Message
        Write-Error-Custom ("Error pushing " + $ImageTag + ": " + $err)
        return $false
    }
}

# Login to registry (if needed)
function Connect-Registry {
    param([string]$RegistryUrl)
    
    Write-Step "Checking registry authentication..."
    
    # For private registries, you might need to login
    # Uncomment and modify the following lines if authentication is required:
    
    # Write-Host "Registry login required. Please enter credentials:"
    # try {
    #     & docker login $RegistryUrl
    #     if ($LASTEXITCODE -eq 0) {
    #         Write-Success "Successfully logged in to registry"
    #         return $true
    #     } else {
    #         Write-Error-Custom "Failed to login to registry"
    #         return $false
    #     }
    # }
    # catch {
    #     Write-Error-Custom ("Error during registry login: " + $_.Exception.Message)
    #     return $false
    # }
    
    Write-Success "Assuming registry access (no authentication required)"
    return $true
}

# Main execution
try {
    Write-ColorOutput "IELTS Grading System - Docker Push Script" $Blue
    Write-ColorOutput "=========================================" $Blue
    Write-Host ""
    
    # Check Docker
    Write-Step "Checking Docker installation..."
    if (-not (Test-DockerRunning)) {
        Write-Error-Custom "Docker is not running or not installed. Please start Docker and try again."
        exit 1
    }
    Write-Success "Docker is running"
    
    # Build first if requested
    if ($BuildFirst) {
        Write-Step "Building images first..."
        $buildArgs = @(".\\build.ps1", "-Tag", $Tag, "-Registry", $Registry)
        if ($Verbose) { $buildArgs += "-Verbose" }
        
        & @buildArgs
        if ($LASTEXITCODE -ne 0) {
            Write-Error-Custom "Build failed. Cannot proceed with push."
            exit 1
        }
    }
    
    # Define default images if none specified
    if ($Images.Count -eq 0) {
        $Images = @(
            "$Registry/ielts-frontend:$Tag",
            "$Registry/ielts-api:$Tag"
        )
    } else {
        # Add registry prefix and tag if not present
        $Images = $Images | ForEach-Object {
            if ($_ -notmatch "^$Registry/") {
                ($Registry + "/" + $_ + ":" + $Tag)
            } elseif ($_ -notmatch ":") {
                ($_ + ":" + $Tag)
            } else {
                $_
            }
        }
    }
    
    Write-Host ""
    Write-Step "Push Configuration:"
    Write-Host ('  Registry: {0}' -f $Registry)
    Write-Host ('  Tag: {0}' -f $Tag)
    Write-Host ('  Build First: {0}' -f $BuildFirst)
    Write-Host ('  Verbose: {0}' -f $Verbose)
    Write-Host '  Images to push:'
    foreach ($img in $Images) {
        Write-Host ('    - {0}' -f $img)
    }
    Write-Host ""
    
    # Test registry connectivity
    Test-RegistryConnectivity -RegistryUrl $Registry
    
    # Connect to registry
    if (-not (Connect-Registry -RegistryUrl $Registry)) {
        Write-Error-Custom "Failed to connect to registry"
        exit 1
    }
    
    # Check if images exist locally
    Write-Step "Checking local images..."
    $missingImages = @()
    foreach ($image in $Images) {
        if (-not (Test-ImageExists -ImageTag $image)) {
            $missingImages += $image
            Write-Warning "Image not found locally: $image"
        } else {
            Write-Success "Found locally: $image"
        }
    }
    
    if ($missingImages.Count -gt 0) {
        Write-Host ""
        Write-Error-Custom "Missing images found. Please build them first:"
        foreach ($img in $missingImages) {
            Write-Host "  • $img"
        }
        Write-Host ""
        Write-ColorOutput "Solutions:" $Yellow
        Write-Host "  1. Run './build.ps1' to build all images"
        Write-Host "  2. Run './push.ps1 -BuildFirst' to build and push"
        Write-Host "  3. Build specific images manually with docker build"
        exit 1
    }
    
    # Push images
    Write-Host ""
    $successCount = 0
    $totalCount = $Images.Count
    
    foreach ($image in $Images) {
        Write-Host ""
        if (Push-DockerImage -ImageTag $image) {
            $successCount++
        }
    }
    
    Write-Host ""
    Write-ColorOutput "Push Summary:" $Blue
    Write-ColorOutput "=============" $Blue
    
    if ($successCount -eq $totalCount) {
        Write-Success ("All {0} images pushed successfully!" -f $totalCount)
        Write-Host ""
        Write-ColorOutput "Pushed images:" $Green
        foreach ($image in $Images) {
            Write-Host ('  - {0}' -f $image)
        }
        Write-Host ""
        Write-ColorOutput "Images are now available at:" $Yellow
        Write-Host ('  Registry: {0}' -f $Registry)
        Write-Host ""
        Write-ColorOutput "Next steps:" $Yellow
        Write-Host '  1. Update your deployment configurations to use these images'
        Write-Host '  2. Deploy using docker-compose or Kubernetes'
        exit 0
    } else {
        $failedCount = $totalCount - $successCount
        Write-Error-Custom ("{0} out of {1} images failed to push" -f $failedCount, $totalCount)
        Write-Host ""
        Write-ColorOutput "Troubleshooting:" $Yellow
        Write-Host '  1. Check registry connectivity and authentication'
        Write-Host '  2. Verify image names and tags are correct'
        Write-Host '  3. Check registry permissions and storage space'
        exit 1
    }
}
catch {
    $err = $_.Exception.Message
    Write-Error-Custom ('Unexpected error: {0}' -f $err)
    exit 1
}
