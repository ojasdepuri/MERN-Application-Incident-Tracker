const User = require("../models/User");

function makeUsername(user) {
  const source = user.email ? user.email.split("@")[0] : user.name || "";
  let username = source.toLowerCase().replace(/[^a-z0-9._-]/g, "-");
  username = username.replace(/^[^a-z0-9]+/, "").slice(0, 25);
  if (username.length < 3) username = `user${user._id.toString().slice(-8)}`;
  return username;
}

async function migrateUsers() {
  const collection = User.collection;
  const [existingCollection] = await User.db.db
    .listCollections({ name: collection.collectionName }, { nameOnly: true })
    .toArray();

  if (!existingCollection) {
    await collection.createIndex({ username: 1 }, { unique: true, name: "username_1" });
    return;
  }

  const indexes = await collection.indexes();
  const emailIndex = indexes.find((index) => index.key && index.key.email === 1);
  if (emailIndex) await collection.dropIndex(emailIndex.name);

  const legacyUsers = await collection.find({ username: { $exists: false } }).toArray();
  for (const user of legacyUsers) {
    const base = makeUsername(user);
    let username = base;
    let suffix = 1;
    while (await collection.findOne({ username, _id: { $ne: user._id } })) {
      const ending = `-${suffix}`;
      username = `${base.slice(0, 32 - ending.length)}${ending}`;
      suffix += 1;
    }
    await collection.updateOne(
      { _id: user._id },
      { $set: { username, name: user.name || username } }
    );
  }

  await collection.createIndex({ username: 1 }, { unique: true, name: "username_1" });
}

module.exports = migrateUsers;
