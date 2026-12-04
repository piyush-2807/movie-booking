const authService = require("../services/authServices");
const { signupUser,loginUser,refreshUser,logoutUser } = require("../services/authServices");

async function signupController(req,res){
    const { name,email,password } = req.body;
        if(!name || !email || !password)
        {
            const error = new Error("All fields are required");
            error.statusCode = 400;
            throw error;
        }
        const user = await signupUser(req.body);

        const accessToken = user.accessToken;
        const refreshToken = user.refreshToken;

        res.cookie("accessToken", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 30 * 60 * 1000
        });
        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 60 * 60 * 1000
        });
        res.status(201).json({
            success: true,
            message: "User registered successfully"
        });
};

async function loginController(req,res){
    const { email,password } = req.body;
    if(!email || !password)
    {
        const error = new Error("Email and password are required");
        error.statusCode = 400;
        throw error;
    }
    const user = await loginUser(req.body);

    const accessToken = user.accessToken;
    const refreshToken = user.refreshToken;

    res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 30 * 60 * 1000
    });
    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 1000
    });
    res.status(200).json({
        success: true,
        message: "User logged-in successfully",
    });
}

async function refreshTokenController(req,res){
    const refreshToken = req.cookies.refreshToken;

    if(!refreshToken)
    {
        const error = new Error("Kindly login or signup again");
        error.statusCode = 401;
        throw error;
    }

    const result = await refreshUser(refreshToken);

    const accessToken = result.accessToken;
    const refresh_Token = result.refreshToken;

    res.cookie("accessToken", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 30 * 60 * 1000
        });
        res.cookie("refreshToken", refresh_Token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 60 * 60 * 1000
        });
        return res.status(201).json({
            success: true,
            message: "Refresh token generated"
        });
}

async function logoutController(req,res){
    const refreshToken = req.cookies?.refreshToken;
    if(refreshToken)
    {
        logoutUser(refreshToken);
    }
    res.clearCookie("accessToken");
    res.clearCookie("refreshToken");

    return res.status(200).json({
    message: "Logged out successfully"});
}
module.exports = { signupController,loginController,refreshTokenController,logoutController };