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

    // Supprimer le fichier s'il existe
    const result = await blob.deleteIfExists();

    if (!result.succeeded) {
      context.res = {
        status: 404,
        body: { erreur: "Fichier introuvable" }
      };
      return;
    }

    context.res = {
      status: 200,
      body: {
        message: "Fichier supprimé avec succès",
        nom: filename
      }
    };

  } catch (err) {
    context.log.error(err.message);

    context.res = {
      status: 500,
      body: { erreur: "Erreur lors de la suppression" }
    };
  }
};
