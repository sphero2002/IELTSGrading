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
