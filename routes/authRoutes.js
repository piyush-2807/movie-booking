const router = require("express").Router();
const verifyJWT = require("../middleware/verifyJWT");
const { signupController,loginController,refreshTokenController,logoutController } = require("../controllers/authController");
router.post("/signup",signupController);
router.post("/login",loginController);
router.post("/refresh",refreshTokenController);
router.post("/logout",verifyJWT,logoutController);
module.exports = router;