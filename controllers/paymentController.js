const { confirmPayment } = require("../services/paymentServices");

async function confirmPaymentController(req,res)
{
    const payment_reference = req.body.payment_reference;
    const status = req.body.status;
    const user_id = req.user.id;
    if(!payment_reference || !status)
    {
        const error = new Error("Bad Request");
        error.statusCode = 400;
        throw error;
    }

    const result = await confirmPayment(payment_reference,status,user_id);

    return res.status(200).json({
        success: true,
        message: "Payment Confirmed",
        result
    });
}

module.exports = { confirmPaymentController }