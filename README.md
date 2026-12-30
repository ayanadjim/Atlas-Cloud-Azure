# Atlas Cloud

**Aya AKHALOUI · ENSA Tanger · GSTR3 · Cloud Computing**

Atlas Cloud est une application locale de gestion de fichiers. La page HTML appelle cinq routes Azure Functions en JavaScript. L’API utilise le SDK Azure Storage Blob pour lire et écrire dans Azurite. Aucun compte Azure n’est nécessaire.

[Rapport technique](Atlas-Cloud-Rapport.pdf) · [Captures](screenshots/)

## Démarrage avec Docker Compose

Installer Docker Desktop avec intégration WSL2 et Docker Compose. Ouvrir Ubuntu dans le dossier contenant le Dockerfile. Le premier lancement télécharge les images et dépendances. Les ports 7071 et 10000 doivent être disponibles. Arrêter les éventuelles instances locales de Functions et Azurite avant de lancer Compose.

```bash
docker compose up -d --build
docker compose ps
curl -i http://localhost:7071/api/list
```

Attendre le démarrage de l’API puis ouvrir [Atlas Cloud](http://localhost:7071/api/web). Un premier appel à la liste crée uploads si nécessaire. Pour créer également images et documents, lancer le script fourni dans le conteneur une fois Azurite prêt.

```bash
docker compose exec -w /home/site/wwwroot api node createContainers.js
```

Choisir un petit fichier de test. Après l’envoi, la liste affiche sa taille et sa date. Tester le téléchargement, le lien SAS et la suppression. L’interface utilise uploads pour tous les types de fichiers.

### Arrêt et diagnostic

```bash
docker compose logs --tail 40 api
docker compose logs --tail 30 azurite
docker compose stop
docker compose up -d
```

Azurite stocke les données dans le volume nommé atlas-data monté sur /data. Si ce volume a été créé manuellement, Compose peut signaler sa réutilisation. Conserver ce volume pour retrouver les fichiers. Éviter docker compose down -v lorsque les données doivent être gardées.

Les deux services partagent le réseau via network_mode. Les ports sont publiés sur le service azurite. Le navigateur atteint l’API sur 127.0.0.1:7071 (port interne 80) et le service Blob sur 127.0.0.1:10000. Les routes sont anonymes pour cette démonstration locale. Ne pas les exposer sur Internet.

## Installation sous Ubuntu sans Docker

Arrêter les services Compose. Installer Node.js 22, npm et curl. Depuis la racine du projet, préparer les outils et la configuration locale. Si les outils sont déjà présents, vérifier leurs versions avant de les réinstaller.

```bash
npm install -g azure-functions-core-tools@4 azurite
cd api
npm ci
# Créer le fichier de paramètres uniquement s’il est absent
if [ ! -f local.settings.json ]; then
cat > local.settings.json <<'JSON'
{
  "IsEncrypted": false,
  "Values": {
    "AzureWebJobsStorage": "UseDevelopmentStorage=true",
    "FUNCTIONS_WORKER_RUNTIME": "node",
    "STORAGE_CONNECTION_STRING": "UseDevelopmentStorage=true",
    "BLOB_CONTAINER_NAME": "uploads"
  }
}
JSON
fi
cd ..
azurite --location .azurite --skipApiVersionCheck
```

Dans un deuxième terminal ouvert à la racine du projet, lancer les fonctions.

```bash
cd api
node createContainers.js
func start
```

Ouvrir la même URL /api/web. Les données locales de .azurite sont indépendantes du volume Docker. Garder local.settings.json et node_modules hors de Git. La variable BLOB_CONTAINER_NAME évite un conflit avec le nom réservé CONTAINER_NAME.

## Tests des routes

Dans un troisième terminal Bash, utiliser un fichier de démonstration au nom unique. La suppression de fin de test cible uniquement ce fichier.

```bash
base=http://localhost:7071/api
nom="demo-$(date +%s).txt"
tmp=$(mktemp -d)
printf 'Bonjour Azure !' > "$tmp/$nom"
curl -i -F "file=@$tmp/$nom" "$base/upload"
curl -i "$base/list"
curl -f "$base/download?filename=$nom" -o "$tmp/copie.txt"
cmp "$tmp/$nom" "$tmp/copie.txt" && echo "Fichiers identiques"
# Vérifier la lecture SAS sans afficher le jeton dans le terminal
lien=$(curl -fsS "$base/sas?filename=$nom" | python3 -c 'import json,sys; print(json.load(sys.stdin)["url"])')
curl -fsS "$lien"
unset lien
curl -i -X DELETE "$base/delete?filename=$nom"
curl -i "$base/download?filename=$nom"
```

Le test SAS en ligne de commande nécessite Python 3. Le lien permet de lire un seul blob pendant 15 minutes sur le poste local. Ne pas publier la signature.

| Méthode et route | Fonction | Réponse attendue |
|---|---|---|
| POST /api/upload | Formulaire file ou corps brut avec filename | 201 |
| GET /api/list | Noms, tailles, types, dates et total | 200 |
| GET /api/download?filename=… | Contenu binaire | 200 ou 404 |
| DELETE /api/delete?filename=… | Suppression | 200 ou 404 |
| GET /api/sas?filename=… | URL de lecture temporaire | 200 ou 404 |
| GET /api/web | Page HTML | 200 |

Un nom manquant pour le téléchargement, la suppression ou le partage entraîne une réponse 400. En cas de réponse 500, vérifier les journaux et l’accès à Azurite. Le téléchargement est chargé en mémoire, privilégier de petits fichiers de démonstration.

## Organisation du dépôt

- **api/** contient host.json, les dépendances npm, le script de création des conteneurs et les dossiers des fonctions. Chaque dossier associe une configuration function.json et un traitement index.js.
- **frontend/index.html** regroupe l’interface, les styles et les appels fetch.
- **Dockerfile** construit l’image de l’API et de la page web. **docker-compose.yml** orchestre les services.
- **screenshots/** réunit les cinq preuves demandées.

![Interface Atlas Cloud](screenshots/05-interface-web.png)
