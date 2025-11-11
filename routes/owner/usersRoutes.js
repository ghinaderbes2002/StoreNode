import express from "express";
import {
  createUser,
  getUsers,
  updateUser,
  deleteUser,
} from "../../controllers/owner/usersController.js";

const router = express.Router();

router.post("/:storeId/users", createUser);
router.get("/:storeId/users", getUsers);
router.patch("/:storeId/users/:userId", updateUser);
router.delete("/:storeId/users/:userId", deleteUser);

export default router;
