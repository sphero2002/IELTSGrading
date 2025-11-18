# Docker Setup for IELTS Grading System

This guide explains how to run the IELTS Grading System using Docker Compose.

## Prerequisites

- Docker Desktop installed on your machine
- Docker Compose v3.8 or higher

## Quick Start

1. **Clone the repository** (if not already done):
   ```bash
   git clone <repository-url>
   cd IELTSGradingSystem
   ```

2. **Build and run the services**:
   ```bash
   docker-compose up --build
   ```

3. **Access the applications**:
   - Frontend (Next.js): http://localhost:3000
   - API (Swagger UI): http://localhost:5050
   - API Health Check: http://localhost:5050/health

## Building and Pushing Docker Images

The project includes PowerShell scripts to simplify building and pushing Docker images to a registry.

### Building Images

Use `build.ps1` to build all Docker images:

```powershell
# Build with default settings (tag: latest, registry: 103.162.21.46:15000)
.\build.ps1

# Build with specific tag
.\build.ps1 -Tag v1.0.0

# Build with custom registry
.\build.ps1 -Registry your-registry.com:5000

# Build without using cache
.\build.ps1 -NoCache

# Build with verbose output (shows detailed build logs)
.\build.ps1 -Verbose

# Combine options
.\build.ps1 -Tag v1.0.0 -Registry your-registry.com:5000 -Verbose
```

**Build Script Options:**
- `-Tag`: Image tag (default: `latest`)
- `-Registry`: Docker registry URL (default: `103.162.21.46:15000`)
- `-NoCache`: Build without using cache
- `-Verbose`: Show detailed build logs

**What it builds:**
- `ielts-frontend`: Next.js frontend application
- `ielts-api`: .NET API backend

### Pushing Images

Use `push.ps1` to push built images to the registry:

```powershell
# Push images with default settings
.\push.ps1

# Push with specific tag
.\push.ps1 -Tag v1.0.0

# Build first, then push
.\push.ps1 -BuildFirst

# Push with verbose output
.\push.ps1 -Verbose

# Push specific images only
.\push.ps1 -Images @("ielts-frontend", "ielts-api")

# Combine options
.\push.ps1 -Tag v1.0.0 -BuildFirst -Verbose
```

**Push Script Options:**
- `-Tag`: Image tag to push (default: `latest`)
- `-Registry`: Docker registry URL (default: `103.162.21.46:15000`)
- `-BuildFirst`: Build images before pushing
- `-Verbose`: Show detailed push logs
- `-Images`: Array of specific images to push (default: all images)

**Workflow Example:**

```powershell
# 1. Build images with version tag
.\build.ps1 -Tag v1.0.0 -Verbose

# 2. Push to registry
.\push.ps1 -Tag v1.0.0

# Or do both in one command
.\push.ps1 -Tag v1.0.0 -BuildFirst -Verbose
```

**Note:** The scripts assume the registry is accessible. For private registries, you may need to login first:
```powershell
docker login 103.162.21.46:15000
```

## Services

### Frontend (Next.js)
- **Port**: 3000
- **Technology**: Next.js 15.5.5 with React 19
- **Features**: Modern UI with Radix UI components, Tailwind CSS
- **API Integration**: Connects to the .NET API at port 5050

### API (.NET)
- **Port**: 5050
- **Technology**: .NET 9.0 Web API
- **Features**: 
  - IELTS essay grading with Gemini AI
  - File upload support (.txt files)
  - Swagger documentation
  - CORS enabled for frontend integration

## Development Mode

For development with hot reload:

```bash
# Run in development mode with volume mounting
docker-compose -f docker-compose.yml -f docker-compose.override.yml up --build
```

## Environment Variables

The following environment variables are configured:

### Frontend
- `NEXT_PUBLIC_API_URL`: API base URL (default: http://localhost:5050)

### API
- `ASPNETCORE_ENVIRONMENT`: Environment (Development/Production)
- `ASPNETCORE_URLS`: API binding URL
- `Gemini__ApiKeys`: Gemini AI API keys
- `Gemini__Model`: AI model name
- `Gemini__Temperature`: AI temperature setting
- `Gemini__MaxTokens`: Maximum tokens for AI response
- `Gemini__TopP`: Top-p sampling parameter
- `Gemini__TopK`: Top-k sampling parameter

## Useful Commands

```bash
# Build and start services
docker-compose up --build

# Start services in background
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f

# View logs for specific service
docker-compose logs -f frontend
docker-compose logs -f api

# Rebuild specific service
docker-compose up --build frontend

# Remove all containers and volumes
docker-compose down -v

# Clean up unused images
docker system prune
```

## Troubleshooting

### Port Conflicts
If ports 3000 or 5050 are already in use, modify the ports in `docker-compose.yml`:
```yaml
ports:
  - "3001:3000"  # Frontend on port 3001
  - "5051:5050"  # API on port 5051
```

### API Connection Issues
- Ensure the API is running and accessible at http://localhost:5050
- Check the `NEXT_PUBLIC_API_URL` environment variable
- Verify CORS settings in the API

### Build Issues
- Clear Docker cache: `docker system prune -a`
- Rebuild without cache: `docker-compose build --no-cache`

## File Structure

```
IELTSGradingSystem/
├── docker-compose.yml              # Main compose file
├── docker-compose.override.yml     # Development overrides
├── FE/
│   ├── Dockerfile                  # Frontend Dockerfile
│   └── next.config.ts             # Next.js config with standalone output
├── IELTSGrading.API.Demo/
│   └── Dockerfile                  # API Dockerfile
└── README-Docker.md               # This file
```

## Production Deployment

For production deployment:

1. Update environment variables for production
2. Set `NODE_ENV=production` for frontend
3. Set `ASPNETCORE_ENVIRONMENT=Production` for API
4. Configure proper API keys and security settings
5. Use a reverse proxy (nginx) for production setup
