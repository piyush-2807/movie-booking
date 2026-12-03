const router = require("express").Router();
const { getMoviesController,getMovieController,movieCinemaController,showsMovieController } = require("../controllers/movieController");

router.get("/",getMoviesController);
router.get("/:id",getMovieController);
router.get("/:id/cinemas",movieCinemaController);
router.get("/:id/cinemas/:cinemaId/shows",showsMovieController);
module.exports = router;