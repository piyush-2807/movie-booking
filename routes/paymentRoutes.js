const router = require("express").Router();
const { confirmPaymentController } = require("../controllers/paymentController");

router.post("/confirm/",confirmPaymentController);

module.exports = router;