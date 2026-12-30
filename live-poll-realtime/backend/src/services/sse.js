const clients = new Set();
let eventId = 0;

function addClient(response) {
  clients.add(response);
  response.on("close", () => clients.delete(response));
}

function sendEvent(response, event, data, id) {
  response.write(`id: ${id}\n`);
  response.write(`event: ${event}\n`);
  response.write(`data: ${JSON.stringify(data)}\n\n`);
}

function broadcastResults(results) {
  eventId += 1;
  for (const client of clients) {
    try {
      sendEvent(client, "results", results, eventId);
    } catch {
      clients.delete(client);
    }
  }
}

function getClientCount() {
  return clients.size;
}

module.exports = { addClient, sendEvent, broadcastResults, getClientCount };
