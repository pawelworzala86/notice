import { MongoClient, type Db } from "mongodb";

declare global {
  var mongoClientPromise: Promise<MongoClient> | undefined;
}

export async function getDatabase(): Promise<Db | null> {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;

  if (!global.mongoClientPromise) {
    global.mongoClientPromise = new MongoClient(uri).connect();
  }

  const client = await global.mongoClientPromise;
  return client.db(process.env.MONGODB_DB ?? "notice");
}
