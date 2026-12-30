const { BlobServiceClient } = require("@azure/storage-blob");

module.exports = async function (context, req) {
  try {
    // Récupération de la configuration
    const connStr = process.env.STORAGE_CONNECTION_STRING;
    const containerName = process.env.BLOB_CONTAINER_NAME || "uploads";

    // Connexion à Azurite
    const client = BlobServiceClient.fromConnectionString(connStr);

    const container = client.getContainerClient(containerName);

    await container.createIfNotExists();

    // Récupération des fichiers
    const fichiers = [];

    for await (const blob of container.listBlobsFlat()) {
      fichiers.push({
        nom: blob.name,
        taille: blob.properties.contentLength,
        type: blob.properties.contentType,
        date: blob.properties.lastModified
      });
    }

    // Réponse JSON
    context.res = {
      status: 200,
      headers: {
        "Content-Type": "application/json"
      },
      body: {
        fichiers: fichiers,
        total: fichiers.length
      }
    };

  } catch (err) {
    context.log.error(err.message);

    context.res = {
      status: 500,
      body: {
        erreur: "Impossible de récupérer les fichiers."
      }
    };
  }
};
