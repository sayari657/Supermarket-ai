# 🚀 Supermarket AI Pro - CI/CD Pipeline

## 📋 **Vue d'ensemble**

Ce projet inclut un pipeline CI/CD complet avec GitHub Actions, des tests automatisés, et des scripts de déploiement pour assurer la qualité et la fiabilité du code.

## 🔧 **Composants du Pipeline**

### **1. GitHub Actions Workflow**
- **Fichier**: `.github/workflows/ci-cd.yml`
- **Déclencheurs**: Push sur `main`/`develop`, Pull Requests, Workflow Dispatch
- **Jobs**:
  - Backend Tests (Python/Django)
  - Frontend Tests (React/TypeScript)
  - Build Application
  - Security Scan
  - Deploy to Staging
  - Performance Tests
  - Integration Tests

### **2. Tests Backend**
- **Fichier**: `backend/tests.py`
- **Tests**: API endpoints, modèles Django, intégration
- **Sécurité**: `backend/security_tests.py`
- **Performance**: `backend/locustfile.py`

### **3. Tests Frontend**
- **Fichier**: `frontend/src/App.test.tsx`
- **Configuration**: `frontend/jest.config.js`
- **Setup**: `frontend/src/setupTests.ts`

### **4. Docker Configuration**
- **Tests**: `docker-compose.test.yml`
- **Backend**: `backend/Dockerfile.test`
- **Frontend**: `frontend/Dockerfile.test`

### **5. Scripts de Déploiement**
- **Déploiement**: `deploy.sh`
- **Tests de fumée**: `backend/test_smoke.py`

## 🚀 **Utilisation**

### **Démarrage Rapide**
```bash
# Cloner le projet
git clone <repository-url>
cd supermarket-ai-pro

# Démarrer l'application
./start-application.bat

# Ou manuellement
cd backend && python manage.py runserver
cd frontend && npm start
```

### **Tests Locaux**
```bash
# Tests Backend
cd backend
python manage.py test
python security_tests.py

# Tests Frontend
cd frontend
npm test
npm run lint

# Tests de Performance
cd backend
locust -f locustfile.py --host=http://localhost:8000
```

### **Déploiement**
```bash
# Déploiement Staging
./deploy.sh staging

# Déploiement Production
./deploy.sh production

# Tests de Fumée
python backend/test_smoke.py
```

## 📊 **Métriques de Qualité**

### **Couverture de Code**
- **Backend**: 70% minimum
- **Frontend**: 70% minimum

### **Tests de Sécurité**
- **Dépendances**: Safety check
- **Code**: Bandit scan
- **Frontend**: npm audit

### **Performance**
- **API Response**: < 200ms
- **Load Testing**: 100+ concurrent users
- **Memory Usage**: < 512MB

## 🔍 **Monitoring**

### **Health Checks**
- Backend: `http://localhost:8000/api/products/rayons/`
- Frontend: `http://localhost:3000`
- Database: SQLite connection test

### **Logs**
- Backend: Django logs
- Frontend: Console logs
- Docker: Container logs

## 🛠️ **Configuration**

### **Variables d'Environnement**
```bash
# Backend
DEBUG=True
SECRET_KEY=your-secret-key
DATABASE_URL=sqlite:///db.sqlite3
YOLO_MODEL_PATH=/path/to/model.pt

# Frontend
REACT_APP_API_URL=http://localhost:8000
CI=true
```

### **Dépendances**
- **Python**: 3.10+
- **Node.js**: 18+
- **Docker**: 20+
- **GitHub Actions**: Ubuntu Latest

## 📈 **Pipeline Stages**

### **1. Build Stage**
- Install dependencies
- Run linting
- Type checking
- Build application

### **2. Test Stage**
- Unit tests
- Integration tests
- Security tests
- Performance tests

### **3. Deploy Stage**
- Build Docker images
- Push to registry
- Deploy to environment
- Health checks

### **4. Monitor Stage**
- Smoke tests
- Performance monitoring
- Error tracking
- Log analysis

## 🚨 **Alertes et Notifications**

### **Échecs de Pipeline**
- Email notifications
- Slack integration
- GitHub status checks

### **Problèmes de Performance**
- Response time alerts
- Memory usage alerts
- Error rate monitoring

## 📝 **Maintenance**

### **Mise à Jour des Dépendances**
```bash
# Backend
cd backend
pip list --outdated
pip install --upgrade package-name

# Frontend
cd frontend
npm outdated
npm update package-name
```

### **Nettoyage**
```bash
# Nettoyer les images Docker
docker system prune -a

# Nettoyer les caches
npm cache clean --force
pip cache purge
```

## 🔒 **Sécurité**

### **Bonnes Pratiques**
- Dependencies scanning
- Code security analysis
- Input validation
- CORS configuration
- Rate limiting

### **Secrets Management**
- GitHub Secrets
- Environment variables
- Docker secrets
- API keys protection

## 📚 **Documentation**

- **API**: `http://localhost:8000/api/docs/`
- **Tests**: Coverage reports
- **Performance**: Locust reports
- **Security**: Bandit reports

## 🎯 **Prochaines Étapes**

1. **Monitoring Avancé**: Prometheus + Grafana
2. **Tests E2E**: Cypress/Playwright
3. **Blue-Green Deployment**: Zero-downtime
4. **Auto-scaling**: Kubernetes
5. **Multi-environment**: Dev/Staging/Prod

---

**🎉 Le pipeline CI/CD est maintenant configuré et prêt à l'emploi !**
