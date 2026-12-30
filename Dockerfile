# Image officielle Azure Functions avec Node.js 22
FROM mcr.microsoft.com/azure-functions/node:4-node22

# Configuration Azure Functions
ENV AzureWebJobsScriptRoot=/home/site/wwwroot \
    AzureFunctionsJobHost__Logging__Console__IsEnabled=true \
    FUNCTIONS_WORKER_RUNTIME=node \
    BLOB_CONTAINER_NAME=uploads

# Répertoire de travail
WORKDIR /home/site/wwwroot

# Copier les dépendances
COPY api/package*.json ./

# Installer les dépendances
RUN npm ci --omit=dev

# Copier le code de l'API
COPY api/ ./

# Copier l'interface web
COPY frontend/ /home/site/frontend/

# Port interne du conteneur
EXPOSE 80

# Démarrage assuré par l'image Azure Functions
