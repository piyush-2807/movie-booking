const { pool } = require("../config/db");

async function holdPrice(hold_id)
{
    const result = await pool.query(
        `SELECT shse.seat_id, shse.show_id, sh.base_price FROM
        shows sh JOIN show_seats shse ON sh.id = shse.show_id JOIN
        hold_items hi ON hi.show_seat_id = shse.id WHERE
        hi.hold_id = $1`,
        [hold_id]
    )

    if (result.rows.length === 0) {
        const error = new Error("No seats found for this hold");
        error.statusCode = 404;
        throw error;
    }

    const basePrice = Number(result.rows[0].base_price);
    const seatCount = result.rows.length;
    const totalPrice = basePrice * seatCount;
    

    return {
        hold_id,
        seatCount,
        basePrice,
        totalPrice
    };
}

module.exports = { calculatePrice };