# Production Deployment Guide

## Critical Production Requirements

### 1. Session Store (REQUIRED)
⚠️ **CRITICAL**: Replace MemoryStore with production-ready session store

**Current Issue**: Using express-session default MemoryStore
**Production Risk**: Memory leaks, no horizontal scaling, session loss on restart

**Solution**: Install Redis or Postgres session store
```bash
npm install connect-redis redis
# OR
npm install connect-pg-simple
```

**Configuration Example (Redis)**:
```javascript
import RedisStore from 'connect-redis';
import redis from 'redis';

const redisClient = redis.createClient({
  url: process.env.REDIS_URL
});

app.use(session({
  store: new RedisStore({ client: redisClient }),
  secret: process.env.SESSION_SECRET,
  // ... other config
}));
```

**Configuration Example (PostgreSQL)**:
```javascript
import connectPgSimple from 'connect-pg-simple';
const PgSession = connectPgSimple(session);

app.use(session({
  store: new PgSession({
    conObject: {
      connectionString: process.env.DATABASE_URL,
    },
  }),
  secret: process.env.SESSION_SECRET,
  // ... other config
}));
```

### 2. Environment Variables (REQUIRED)
```bash
# Required in production
SESSION_SECRET=your-strong-random-secret-here
REDIS_URL=redis://localhost:6379  # If using Redis
DATABASE_URL=postgresql://...     # Already configured
```

### 3. Reverse Proxy Setup
If deploying behind nginx/cloudflare:
```javascript
app.set('trust proxy', 1);
```

### 4. Database Performance
✅ **Already Optimized**:
- 11+ database indexes added
- Bulk query operations implemented
- 60-second dashboard caching with TTL

### 5. Security
✅ **Already Secured**:
- Password hashes removed from API responses
- sameSite cookie protection enabled
- SESSION_SECRET validation enforced
- CSRF protection via sameSite=lax

## Deployment Checklist
- [ ] Set up Redis/Postgres session store
- [ ] Configure SESSION_SECRET environment variable
- [ ] Set trust proxy if behind reverse proxy
- [ ] Test horizontal scaling with session persistence
- [ ] Monitor cache hit rates and performance