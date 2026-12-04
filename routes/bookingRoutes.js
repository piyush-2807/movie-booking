const router = require("express").Router();
const verifyJWT = require("../middleware/verifyJWT");
const { bookingHoldController,holdPriceController,createBookingController,createPaymentController } = require("../controllers/bookingController");

router.post("/hold",verifyJWT,bookingHoldController);
router.get("/price/:holdId",verifyJWT,holdPriceController);
router.post("/create/:holdId",verifyJWT,createBookingController);
module.exports = router;