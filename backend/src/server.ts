import mongoose from "mongoose";
import app from "./app";
import config from "./app/config";
import { seedSuperAdmin } from "./app/modules/role/role.controller"; // apna path check karo
// import { startVideoExpiryScheduler } from './app/schedulers/videoExpiryScheduler';

async function main() {
  try {
    await mongoose.connect(config.database_url as string);

    // pehli baar superadmin banata hai, pehle se ho to skip
    await seedSuperAdmin();

    app.listen(config.port, () => {
      console.log(`server is running on ports ${config.port}`);

      // Start video expiry scheduler (runs every hour)
      // startVideoExpiryScheduler(60 * 60 * 1000);
    });
  } catch (err) {
    console.log(err);
  }
}

main();
