const { BlobServiceClient } = require("@azure/storage-blob");

module.exports = async function (context, req) {
  try {
    const connStr = process.env.STORAGE_CONNECTION_STRING;
    const containerName = process.env.BLOB_CONTAINER_NAME || "uploads";

    const client = BlobServiceClient.fromConnectionString(connStr);
    const container = client.getContainerClient(containerName);

    await container.createIfNotExists();

    let filename = req.query.filename;
    let fileContent;
    let contentType = req.headers["content-type"] || "application/octet-stream";

    // Traitement des fichiers envoyés par formulaire
    if (contentType.includes("multipart/form-data")) {
      const response = new Response(req.bufferBody, {
        headers: { "Content-Type": contentType }
      });

      const form = await response.formData();
      const file = form.get("file");

      if (!file || typeof file.arrayBuffer !== "function") {
        context.res = {
          status: 400,
          body: { erreur: "Aucun fichier sélectionné" }
        };
        return;
      }

      filename = file.name;
      fileContent = Buffer.from(await file.arrayBuffer());
      contentType = file.type || "application/octet-stream";

    } else {
      fileContent = req.bufferBody;
    }

    // Vérification des données
    if (!filename || !fileContent || fileContent.length === 0) {
      context.res = {
        status: 400,
        body: { erreur: "Nom ou contenu du fichier manquant" }
      };
      return;
    }

    // Envoi du fichier vers Azurite
    const blob = container.getBlockBlobClient(filename);

    await blob.uploadData(fileContent, {
      blobHTTPHeaders: {
        blobContentType: contentType
      }
    });

    context.res = {
      status: 201,
      body: {
        message: "Fichier envoyé avec succès",
        nom: filename,
        taille: fileContent.length,
        conteneur: containerName
      }
    };

  } catch (err) {
    context.log.error(err.message);

    context.res = {
      status: 500,
      body: { erreur: "Erreur lors de l'envoi du fichier" }
    };
  }
};
