const mongoose = require("mongoose");
const { seedCustomerGroups } = require("../utils/seedCustomerGroups");

function dbconfig() {
  mongoose
    .connect(
      `mongodb+srv://automallbdltd_db_user:jqkCqEy7MaaHemrC@cluster0.ol5pm8g.mongodb.net/?appName=Cluster0`,
    )
    .then(async () => {
      console.log("Connected!");
      await seedCustomerGroups();
    });
}

module.exports = dbconfig;
