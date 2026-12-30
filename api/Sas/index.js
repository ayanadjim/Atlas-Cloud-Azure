const {
  BlobServiceClient,
  BlobSASPermissions
} = require("@azure/storage-blob");

module.exports = async function (context, req) {
  try {
    const filename = req.query.filename;

    if (!filename) {
      context.res = {
        status: 400,
        body: { erreur: "Nom du fichier obligatoire" }
      };
      return;
    }

    // Connexion à Azurite
    const client = BlobServiceClient.fromConnectionString(
      process.env.STORAGE_CONNECTION_STRING
    );

    const container = client.getContainerClient(
      process.env.BLOB_CONTAINER_NAME || "uploads"
    );

    const blob = container.getBlockBlobClient(filename);

    // Vérifier l'existence du fichier
    if (!(await blob.exists())) {
      context.res = {
        status: 404,
        body: { erreur: "Fichier introuvable" }
      };
      return;
    }

    // Expiration après 15 minutes
    const expiration = new Date(Date.now() + 15 * 60 * 1000);

    // Génération du lien en lecture seule
    const url = await blob.generateSasUrl({
      permissions: BlobSASPermissions.parse("r"),
      expiresOn: expiration
    });

    context.res = {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      },
      body: {
        message: "Lien SAS généré avec succès",
        fichier: filename,
        permission: "Lecture seule",
        duree: "15 minutes",
        expiration: expiration.toISOString(),
        url: url
      }
    };

  } catch (err) {
    context.log.error(err.message);

    context.res = {
      status: 500,
      body: { erreur: "Erreur de génération du lien SAS" }
    };
  }
};
