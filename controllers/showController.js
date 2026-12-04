const { showSeats } = require("../services/showService");
async function showSeatsController(req,res)
{
    const show_id = req.params?.showId;
    if(!show_id)
    { 
        const error = new Error("Kindly provide show id");
        error.statusCode = 401;
        throw error;
    }

    const result = await showSeats(show_id);

    return res.status(200).json({
        success: true,
        message: "Seats fetched successfully",
        result
    });
}

module.exports = { showSeatsController };