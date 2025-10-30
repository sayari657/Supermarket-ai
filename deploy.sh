#!/bin/bash

# Supermarket AI Pro - Deployment Script
# This script handles deployment to different environments

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
ENVIRONMENT=${1:-staging}
VERSION=${2:-latest}
DOCKER_REGISTRY=${DOCKER_REGISTRY:-localhost:5000}
PROJECT_NAME="supermarket-ai-pro"

echo -e "${BLUE}🚀 Starting deployment to ${ENVIRONMENT} environment${NC}"

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    print_error "Docker is not running. Please start Docker and try again."
    exit 1
fi

# Check if required files exist
if [ ! -f "docker-compose.yml" ]; then
    print_error "docker-compose.yml not found. Please run this script from the project root."
    exit 1
fi

# Build and push images
print_status "Building Docker images..."
docker-compose build

# Tag images for registry
print_status "Tagging images for registry..."
docker tag ${PROJECT_NAME}_backend:latest ${DOCKER_REGISTRY}/${PROJECT_NAME}_backend:${VERSION}
docker tag ${PROJECT_NAME}_frontend:latest ${DOCKER_REGISTRY}/${PROJECT_NAME}_frontend:${VERSION}

# Push images to registry
print_status "Pushing images to registry..."
docker push ${DOCKER_REGISTRY}/${PROJECT_NAME}_backend:${VERSION}
docker push ${DOCKER_REGISTRY}/${PROJECT_NAME}_frontend:${VERSION}

# Deploy based on environment
case $ENVIRONMENT in
    "staging")
        print_status "Deploying to staging environment..."
        docker-compose -f docker-compose.yml -f docker-compose.staging.yml up -d
        ;;
    "production")
        print_status "Deploying to production environment..."
        docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
        ;;
    "test")
        print_status "Deploying to test environment..."
        docker-compose -f docker-compose.test.yml up -d
        ;;
    *)
        print_error "Unknown environment: $ENVIRONMENT"
        print_warning "Available environments: staging, production, test"
        exit 1
        ;;
esac

# Wait for services to be healthy
print_status "Waiting for services to be healthy..."
sleep 30

# Run health checks
print_status "Running health checks..."

# Check backend health
if curl -f http://localhost:8000/api/products/rayons/ > /dev/null 2>&1; then
    print_status "Backend is healthy"
else
    print_error "Backend health check failed"
    exit 1
fi

# Check frontend health
if curl -f http://localhost:3000 > /dev/null 2>&1; then
    print_status "Frontend is healthy"
else
    print_error "Frontend health check failed"
    exit 1
fi

# Run smoke tests
print_status "Running smoke tests..."
python backend/test_smoke.py

# Display deployment information
print_status "Deployment completed successfully!"
echo -e "${BLUE}📊 Deployment Information:${NC}"
echo "Environment: $ENVIRONMENT"
echo "Version: $VERSION"
echo "Backend URL: http://localhost:8000"
echo "Frontend URL: http://localhost:3000"
echo "API Documentation: http://localhost:8000/api/docs/"

# Display service status
print_status "Service Status:"
docker-compose ps

print_status "Deployment completed! 🎉"
