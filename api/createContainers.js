const { BlobServiceClient } = require("@azure/storage-blob");

async function main() {
  const client = BlobServiceClient.fromConnectionString(
    "UseDevelopmentStorage=true"
  );

  const containers = ["uploads", "images", "documents"];

  for (const name of containers) {
    const container = client.getContainerClient(name);
    const result = await container.createIfNotExists();

    if (result.succeeded) {
      console.log("Conteneur créé :", name);
    } else {
      console.log("Conteneur déjà existant :", name);
    }
  }

  console.log("\nListe des conteneurs disponibles :");

  for await (const container of client.listContainers()) {
    console.log("-", container.name);
  }
}

main().catch(error => {
  console.error("Erreur :", error.message);
  process.exitCode = 1;
});
