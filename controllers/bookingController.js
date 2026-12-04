const { bookingHold,holdPrice,createBooking,createPayment } = require("../services/bookingServices");

async function bookingHoldController(req,res){
    const show_id = req.body?.showId;
    const seat_ids = req.body?.seatIds;
    const user_id = req.user.id;
    if(!show_id || !seat_ids)
    {
        const error = new Error("Bad Request");
        error.statusCode = 401;
        throw error;
    }

    const result = await bookingHold(user_id,show_id,seat_ids);

    return res.status(200).json({
        success: true,
        message: "Seats holded succesfully",
        result
    });
}

async function holdPriceController(req,res){
    const hold_id = req.params?.holdId;
    if(!hold_id)
    {
        const error = new Error("Bad Request");
        error.statusCode = 400;
        throw error;
    }

    const result = await holdPrice(hold_id);
    return res.status(200).json({
        result
    })
}

async function createBookingController(req,res) {
    const user_id = req.user.id;
    const hold_id = req.params?.holdId;
    if(!user_id || !hold_id)
    {
        const error = new Error("Bad Request");
        error.statusCode = 400;
        throw error;
    }

    const result = await createBooking(user_id,hold_id);

    return res.status(200).json({
        success: true,
        message: "Booking created succesfully",
        result
    });
}

module.exports = { bookingHoldController,holdPriceController,createBookingController }