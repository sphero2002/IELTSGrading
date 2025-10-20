# Use .NET 8 runtime as base image
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 5050

# Use .NET 8 SDK for building
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy project files
COPY ["IELTSGrading.API.Demo/IELTSGrading.API.Demo.csproj", "IELTSGrading.API.Demo/"]
COPY ["IELTSGrading.AI.Core/IELTSGrading.AI.Core.csproj", "IELTSGrading.AI.Core/"]

# Restore dependencies
RUN dotnet restore "IELTSGrading.API.Demo/IELTSGrading.API.Demo.csproj"

# Copy all source code
COPY . .

# Build and publish the application
WORKDIR "/src/IELTSGrading.API.Demo"
RUN dotnet publish "IELTSGrading.API.Demo.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Final stage/image
FROM base AS final
WORKDIR /app
COPY --from=build /app/publish .

# Set environment variables
ENV ASPNETCORE_URLS=http://+:5050
ENV ASPNETCORE_ENVIRONMENT=Development

ENTRYPOINT ["dotnet", "IELTSGrading.API.Demo.dll"]