const { getMovies,getMovie,getCinemas,showsMovie } = require("../services/movieServices");


async function getMoviesController(req,res){
    const movies = await getMovies();
    return res.status(200).json({
        success : true,
        message: "Movies fetched succesfully",
        movies
    });
}

async function getMovieController(req,res){
    const movie_id = req.params?.id;
    if(!movie_id)
    {
        const error = new Error("Movie id is required");
        error.statusCode = 401;
        throw error;
    }
    const movie = await getMovie(movie_id);
    return res.status(200).json({
        success: true,
        message: "Movie fetched successfully",
        movie
    });
}

async function movieCinemaController(req,res){
    const movie_id = req.params?.id;
    if(!movie_id)
    {
        const error = new Error("Movie id is required");
        error.statusCode = 401;
        throw error;
    }
    const cinemas = await getCinemas(movie_id);
    return res.status(200).json({
        success: true,
        message: "Cinemas for movie fetched",
        cinemas
    });
}

async function showsMovieController(req,res){
    const movieId = req.params.id;
    const cinemaId = req.params.cinemaId;
    if(!movieId || !cinemaId)
    {
        const error = new Error("Movie is not in the cinema");
        error.statusCode = 401;
        throw error;
    }
    const shows = await showsMovie(movieId,cinemaId);
    return res.status(200).json({
        success: true,
        message: "Shows fetched succesfully",
        shows
    });
}
module.exports = { getMoviesController,getMovieController,movieCinemaController,showsMovieController };