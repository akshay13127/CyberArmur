// CyberArmor MongoDB Initialization
// Runs on first container start

db = db.getSiblingDB('cyberarmor_logs');

// Create collections with validators
db.createCollection('raw_logs', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['node_api_key', 'timestamp'],
      properties: {
        node_api_key:      { bsonType: 'string' },
        remote_addr:       { bsonType: 'string' },
        method:            { bsonType: 'string' },
        request_uri:       { bsonType: 'string' },
        status_code:       { bsonType: 'int' },
        response_time_ms:  { bsonType: 'double' },
        timestamp:         { bsonType: 'date' },
        processed:         { bsonType: 'bool' },
      }
    }
  }
});

// Performance indexes
db.raw_logs.createIndex({ timestamp: -1 });
db.raw_logs.createIndex({ node_api_key: 1, timestamp: -1 });
db.raw_logs.createIndex({ remote_addr: 1 });
db.raw_logs.createIndex({ processed: 1 });
db.raw_logs.createIndex({ status_code: 1 });

// TTL index — auto-delete logs older than 90 days
db.raw_logs.createIndex(
  { timestamp: 1 },
  { expireAfterSeconds: 90 * 24 * 60 * 60, name: 'ttl_90days' }
);

// Compound index for threat detection queries
db.raw_logs.createIndex(
  { processed: 1, timestamp: -1 },
  { name: 'unprocessed_recent' }
);

print('CyberArmor MongoDB collections and indexes created.');
