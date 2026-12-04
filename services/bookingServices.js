const { pool } = require("../config/db");

async function bookingHold( user_id,show_id,seat_ids ) {
    const client = await pool.connect();

    try
    {
        await client.query("BEGIN");

        // Validate duplicate seat IDs
        if (new Set(seat_ids).size !== seat_ids.length) {
            const error = new Error("Duplicate seat IDs are not allowed");
            error.statusCode = 400;
            throw error;
        }

        const result = await client.query(
            `SELECT id FROM show_seats WHERE show_id=$1 AND seat_id = ANY($2::uuid[]) AND status='available' FOR UPDATE`,
            [show_id,seat_ids]
        );
        if(result.rows.length !== seat_ids.length)
        {
            const error = new Error("Bad Request");
            error.statusCode = 400;
            throw error;
        }

        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
        const hold = await client.query(
            `INSERT INTO holds (user_id, show_id, expires_at, status)
            VALUES ($1,$2,$3,$4)
            RETURNING id, expires_at`,
            [user_id,show_id,expiresAt,'active']
        );

        const hold_id = hold.rows[0].id;
        const expires_at = hold.rows[0].expires_at;


        for (const seat of result.rows) {
        await client.query(
        `INSERT INTO hold_items (hold_id, show_seat_id)
         VALUES ($1, $2)`,
        [hold_id, seat.id]
        );
        }

        const up_query = await client.query(
            `UPDATE show_seats SET status = 'held' 
            WHERE show_id = $1 AND seat_id = ANY($2::uuid[])`,
            [show_id,seat_ids]
        );

        await client.query("COMMIT");
        return { hold_id, expires_at };        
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

async function holdPrice(hold_id,db=pool)
{
    const result = await db.query(
        `SELECT shse.seat_id, shse.show_id, sh.base_price FROM
        shows sh JOIN show_seats shse ON sh.id = shse.show_id JOIN
        hold_items hi ON hi.show_seat_id = shse.id JOIN
        holds h ON hi.hold_id = h.id
        WHERE h.id = $1 AND
        h.expires_at > NOW() AND
        h.status = 'active'`,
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

async function createBooking(user_id, hold_id)
{
    const client = await pool.connect();
    try
    {
        await client.query("BEGIN");

        const flag = await client.query(`
            SELECT * FROM holds WHERE status='active' AND expires_at > NOW() AND id=$1 AND user_id=$2 FOR UPDATE
            `,[hold_id,user_id]);

        if(flag.rows.length===0)
        {
            const error = new Error("Bad Request");
            error.statusCode = 400;
            throw error;
        }

        const result = await client.query(
            `SELECT show_id FROM holds
            WHERE id=$1`,
            [hold_id]
        );

        const show_id = result.rows[0].show_id;

        const res = await holdPrice(hold_id,client);
        const totalPrice = res.totalPrice;
        const basePrice = res.basePrice;
        const bookingInsert = await client.query(
            `INSERT INTO bookings (user_id, show_id, hold_id, total_amount, status)
            VALUES
            ($1,$2,$3,$4,$5)
            RETURNING id`,
            [user_id, show_id, hold_id, totalPrice, 'pending']
        );
        const booking_id = bookingInsert.rows[0].id;
        const showSeats = await client.query(
            `SELECT show_seat_id FROM hold_items WHERE hold_id = $1`,
            [hold_id]
        );
        for (const seat of showSeats.rows){
            await client.query(
            `INSERT INTO bookings_item (booking_id, show_seat_id, price)VALUES ($1,$2,$3)`,
            [booking_id,seat.show_seat_id , basePrice]
        );
    }
        const payment_reference = await createPayment(booking_id,client);
        await client.query("COMMIT");
        
        return { booking_id, payment_reference};

    }
    catch(err)
    {
        await client.query("ROLLBACK");
        throw err;
    }
    finally{
        client.release();
    }
}

async function createPayment(booking_id,client)
{
    const payment_reference = crypto.randomUUID();

    const res = await client.query(
        `SELECT total_amount FROM bookings WHERE id=$1`,
        [booking_id]
    );

    const amount = res.rows[0].total_amount;
    const result = await client.query(
        `INSERT INTO payments (booking_id, provider_reference, amount, status, payment_method)
        VALUES ($1,$2,$3,$4,$5)`,
        [booking_id, payment_reference, amount, 'pending', 'UPI']
    );

    return { payment_reference };
}
module.exports = { bookingHold,holdPrice,createBooking,createPayment };