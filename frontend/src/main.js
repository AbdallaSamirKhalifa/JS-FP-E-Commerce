// application entrypoint
import * as service from "./services/user.service.js";
console.log("Testing");

(async () => {
  // let x = await service.activateUser(1);
  // let all = await service.getAllUsers();
  // console.log(all);
  // all = await service.getUserByEmail("admin@example.com");
  // console.log(all);
  // all = await service.getUserById(1);
  // console.log({ ...all });
})();
if (module.hot) module.hot.accept();
