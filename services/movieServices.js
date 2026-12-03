const { pool } = require("../config/db");
async function getMovies()
{
    const movies = await pool.query("SELECT id, title, language, genre FROM movies");
    return movies.rows;
}

async function getMovie(movie_id)
{
    const result = await pool.query("SELECT id, title, description, duration_minutes, language, genre, release_date, rating, status FROM movies WHERE id = $1",[movie_id]);

    if(result.rows.length === 0)
    {
        const error = new Error("Movie not found");
        error.statusCode = 404;
        throw error;
    }

    return result.rows[0];
}

async function getCinemas(movie_id)
{
    const result = await pool.query(
        `SELECT DISTINCT c.id, c.name FROM
        cinemas c JOIN 
        screens sc ON c.id = sc.cinema_id JOIN
        shows s ON sc.id = s.screen_id
        WHERE s.movie_id = $1
        AND s.status = 'scheduled'
        AND s.starts_at > NOW()
        ORDER BY c.name`,
        [movie_id]
    )
    if(result.rows.length===0)
    {
        const error = new Error("No shows for movie");
        error.statusCode = 404;
        throw error;
    }
    return result.rows;
}

async function showsMovie(movie_id,cinema_id)
{
    const result = await pool.query(
        `SELECT sh.id as show_id, sc.id as screen_id, sc.screen_name FROM
        cinemas c JOIN screens sc ON c.id = sc.cinema_id
        JOIN shows sh ON sh.screen_id = sc.id
        WHERE sh.movie_id = $1 AND
        c.id = $2 AND
        sh.status = 'scheduled' AND
        sh.starts_at > NOW()
        ORDER BY sh.starts_at
        `,
        [movie_id,cinema_id]
    )
    if(result.rows.length === 0)
    {
        const error = new Error("No shows Found");
        error.statusCode = 404;
        throw error;
    }
    return result.rows;
}

module.exports = { getMovies,getMovie,getCinemas,showsMovie };