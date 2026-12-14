const { MongoClient, GridFSBucket } = require('mongodb');
const { getMongoUri, getDbName } = require('./mongo');

let bucket;
let client;

async function getBucket() {
  if (bucket) return bucket;
  if (!client) {
    client = new MongoClient(getMongoUri());
    await client.connect();
  }
  const db = client.db(getDbName());
  bucket = new GridFSBucket(db, { bucketName: 'images' });
  return bucket;
}

module.exports = { getBucket };
