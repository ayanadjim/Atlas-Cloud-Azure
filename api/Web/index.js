const {readFile} = require("node:fs/promises");
const path = require("node:path");

module.exports = async function (context) {
  try {
    const page = path.resolve(__dirname, "../../frontend/index.html");
    context.res = {
      status: 200,
      headers: {"Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store"},
      body: await readFile(page, "utf8")
    };
  } catch (error) {
    context.log.error(error.message);
    context.res = {status: 500, body: "Vérifie la présence du fichier frontend/index.html."};
  }
};
