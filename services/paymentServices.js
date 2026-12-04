const { pool } = require("../config/db");


async function confirmPayment(payment_reference, status, user_id)
{
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Validate payment reference and lock payment row
        const valid_reference = await client.query(
            `SELECT * FROM payments WHERE provider_reference = $1 FOR UPDATE`,
            [payment_reference]
        );

        // Check whether payment reference exists
        if(valid_reference.rows.length === 0)
        {
            const error = new Error("Invalid payment reference");
            error.statusCode = 400;
            throw error;
        }

        // Check whether payment is already processed
        if(valid_reference.rows[0].status !== "pending")
        {
            const error = new Error("Payment already processed");
            error.statusCode = 409;
            throw error;
        }

        // Validate incoming status
        if(!(status === "success" || status === "failed"))
        {
            const error = new Error("Bad Request");
            error.statusCode = 400;
            throw error;
        }

        // 2. Retrieve booking and validate user ownership
        const resp = await client.query(
            `SELECT id, user_id, show_id, hold_id
             FROM bookings
             WHERE id = $1`,
            [valid_reference.rows[0].booking_id]
        );

        const booking_id = resp.rows[0].id;
        const show_id = resp.rows[0].show_id;
        const hold_id = resp.rows[0].hold_id;

        if(resp.rows[0].user_id !== user_id)
        {
            const error = new Error("Unauthorized");
            error.statusCode = 403;
            throw error;
        }

        // 3. Validate and lock hold
        const s1 = await client.query(
            `SELECT ho.id FROM
             holds ho
             JOIN bookings bo ON bo.hold_id = ho.id
             WHERE bo.id = $1
             AND ho.status = 'active'
             AND ho.expires_at > NOW()
             FOR UPDATE OF ho`,
            [booking_id]
        );

        // Successful payment requires a valid hold
        if(status === "success" && s1.rows.length === 0)
        {
            const error = new Error("Hold expired or invalid");
            error.statusCode = 400;
            throw error;
        }

        // 4. Update payment status
        await client.query(
            `UPDATE payments SET status = $1
             WHERE provider_reference = $2`,
            [status, payment_reference]
        );

        // 5. Update booking status
        const stat1 = (status === "success") ? "confirmed" : "failed";

        await client.query(
            `UPDATE bookings SET status = $1 WHERE id = $2`,
            [stat1, booking_id]
        );

        // 6. Update hold status
        const stat2 = (status === "success") ? "converted" : "released";

        await client.query(
            `UPDATE holds SET status = $1
             WHERE id = $2 AND status = 'active'`,
            [stat2, hold_id]
        );

        // 7. Update only seats belonging to this hold
        if(status === "success")
        {
            await client.query(
            `UPDATE show_seats SET status = 'booked'
            WHERE id IN (
            SELECT hi.show_seat_id
            FROM hold_items hi
            WHERE hi.hold_id = $1
            )
            AND status = 'held'`,
            [hold_id]
            );
        }
        else
        {
            await client.query(
            `UPDATE show_seats SET status = 'available'
            WHERE id IN (
            SELECT hi.show_seat_id
            FROM hold_items hi
            WHERE hi.hold_id = $1
            )
            AND status = 'held'`,
            [hold_id]
            );
        }

        await client.query("COMMIT");

        return booking_id;
    }
    catch(err)
    {
        await client.query("ROLLBACK");
        throw err;
    }
    finally
    {
        client.release();
    }
}

module.exports = { confirmPayment };
