const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png" };

http.createServer((request, response) => {
  const pathname = request.url.split("?")[0];
  const requested = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.join(root, requested);
  if (!filePath.startsWith(root)) {
    response.writeHead(403);
    return response.end("Forbidden");
  }
  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(404);
      return response.end("Not found");
    }
    response.writeHead(200, { "Content-Type": types[path.extname(filePath)] || "application/octet-stream" });
    response.end(data);
  });
}).listen(4173, "127.0.0.1", () => console.log("Umrah calculator running on http://127.0.0.1:4173"));
