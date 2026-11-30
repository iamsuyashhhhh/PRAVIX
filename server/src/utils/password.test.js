
import { hashPassword, comparePassword } from "./password.js";

const test = async () => {
  const password = "test-password-for-unit-tests";

  const hashedPassword = await hashPassword(password);


  const isValid = await comparePassword(password, hashedPassword);

  console.log("Password matches:", isValid);
};

test();
