const { MongoClient, GridFSBucket } = require('mongodb');

const dbUser = encodeURIComponent(process.env.DB_USER);
const dbPass = encodeURIComponent(process.env.DB_PASS);
const dbName = process.env.DB_NAME;
const clusterUrl = process.env.CLUSTER_URL;

const mongoUri = `mongodb+srv://${dbUser}:${dbPass}@${clusterUrl}/${dbName}?retryWrites=true&w=majority`;

let bucket;
let client;

async function getBucket() {
  if (bucket) return bucket;
  if (!client) {
    client = new MongoClient(mongoUri);
    await client.connect();
  }
  const db = client.db(dbName);
  bucket = new GridFSBucket(db, { bucketName: 'images' });
  return bucket;
}

module.exports = { getBucket };
