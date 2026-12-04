const { pool } = require("../config/db");

async function showSeats(show_id)
{
    const result = await pool.query(
        `SELECT sc.screen_name,sh.id as show_id, sc.id, se.id, se.row_label, se.seat_number, shse.status FROM
        screens sc JOIN shows sh ON sh.screen_id = sc.id
        JOIN seats se ON se.screen_id = sc.id JOIN
        show_seats shse ON shse.seat_id = se.id AND shse.show_id = sh.id
        WHERE sh.id = $1
        `,[show_id]
    ) 
    if(result.rows.length === 0)
    {
        const error = new Error("Seats dont exist");
        error.statusCode = 404;
        throw error;
    }
    return result.rows;
}

module.exports = { showSeats };