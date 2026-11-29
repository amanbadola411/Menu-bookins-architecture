const clients = new Set();

function handleSSEConnection(req, res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
    'Access-Control-Allow-Origin': '*'
  });

  // Initial handshake message
  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', message: 'Real-time order stream established' })}\n\n`);

  clients.add(res);

  req.on('close', () => {
    clients.delete(res);
  });
}

// Keep-alive heartbeat every 20 seconds to prevent proxies or browsers from dropping the stream
setInterval(() => {
  for (const client of clients) {
    try {
      client.write(': heartbeat\n\n');
    } catch (err) {
      clients.delete(client);
    }
  }
}, 20000);

function broadcastOrderEvent(eventType, orderData) {
  const payload = JSON.stringify({
    type: eventType,
    order: orderData,
    timestamp: Date.now()
  });

  for (const client of clients) {
    try {
      client.write(`data: ${payload}\n\n`);
    } catch (err) {
      clients.delete(client);
    }
  }
}

module.exports = {
  handleSSEConnection,
  broadcastOrderEvent
};
