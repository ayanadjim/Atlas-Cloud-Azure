const { BlobServiceClient } = require("@azure/storage-blob");

module.exports = async function (context, req) {
  try {
    const filename = req.query.filename;

    // Vérifier le nom du fichier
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

    // Télécharger le contenu du fichier
    const contenu = await blob.downloadToBuffer();
    const proprietes = await blob.getProperties();

    context.res = {
      status: 200,
      headers: {
        "Content-Type": proprietes.contentType ||
          "application/octet-stream",
        "Content-Disposition":
          `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`
      },
      body: contenu
    };

  } catch (err) {
    context.log.error(err.message);

    context.res = {
      status: 500,
      body: { erreur: "Erreur lors du téléchargement" }
    };
  }
};
