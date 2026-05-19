import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

const connectionCounts = new Map();
const MAX_CONNECTIONS_PER_IP = 10;

export function setupSecurity(app) {
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'", 'ws:', 'wss:'],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'", 'blob:'],
        frameSrc: ["'none'"]
      }
    },
    crossOriginEmbedderPolicy: false
  }));

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: '请求过于频繁，请稍后再试' }
  });

  app.use('/api/', limiter);
}

export function checkSocketConnectionLimit(socket) {
  const ip = socket.handshake.headers['x-forwarded-for']?.split(',')[0].trim()
    || socket.handshake.address;
  const count = (connectionCounts.get(ip) || 0) + 1;
  connectionCounts.set(ip, count);

  if (count > MAX_CONNECTIONS_PER_IP) {
    socket.emit('error', { message: '连接数超过限制' });
    socket.disconnect(true);
    return false;
  }
  socket.on('disconnect', () => {
    const current = connectionCounts.get(ip) || 1;
    if (current <= 1) connectionCounts.delete(ip);
    else connectionCounts.set(ip, current - 1);
  });
  return true;
}
