import "dotenv/config";
import { connectDatabase } from "./db";
import { createApp } from "./app";
import { isEmpty, seedDatabase } from "./CityDex/Database/seed";

const { usingMemory } = await connectDatabase();
if ((usingMemory || process.env.SEED_IF_EMPTY === "true") && (await isEmpty())) {
  await seedDatabase();
  console.log("Seeded demo users, places, stamps and quests");
}

const port = Number(process.env.PORT || 4000);
createApp().listen(port, () => console.log(`CityDex API listening on port ${port}`));
