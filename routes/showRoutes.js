const router = require("express").Router();
const { showSeatsController } = require("../controllers/showController");
router.get("/:showId/seats",showSeatsController);

module.exports = router; 