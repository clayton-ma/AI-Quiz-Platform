import * as controller from "../controllers/user.js";
import express from "express";

const router = express.Router();

router.get("/", controller.getUser);
router.put("/", controller.updateUser);
// router.delete("/", controller.deleteUser);

export default router;
