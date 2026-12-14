const DEFAULT_LOCAL_DB = 'sparesync';
const DEFAULT_CLUSTER_URL = 'parktechies.f09p14a.mongodb.net';

/**
 * Resolve the MongoDB connection URI from MONGO_URI, Atlas env parts, or local MongoDB.
 */
function getMongoUri() {
  if (process.env.MONGO_URI) {
    return process.env.MONGO_URI;
  }

  if (process.env.DB_USER && process.env.DB_PASS && process.env.DB_NAME) {
    const dbUser = encodeURIComponent(process.env.DB_USER);
    const dbPass = encodeURIComponent(process.env.DB_PASS);
    const dbName = process.env.DB_NAME;
    const clusterUrl = process.env.CLUSTER_URL || DEFAULT_CLUSTER_URL;
    return `mongodb+srv://${dbUser}:${dbPass}@${clusterUrl}/${dbName}?retryWrites=true&w=majority`;
  }

  return `mongodb://127.0.0.1:27017/${process.env.DB_NAME || DEFAULT_LOCAL_DB}`;
}

/**
 * Resolve the target MongoDB database name.
 */
function getDbName() {
  if (process.env.DB_NAME) {
    return process.env.DB_NAME;
  }
  const uri = getMongoUri();
  const match = uri.match(/\/([^/?]+)(?:\?|$)/);
  return (match && match[1]) || DEFAULT_LOCAL_DB;
}

module.exports = { getMongoUri, getDbName };
