const jwt = require("jsonwebtoken");

async function verifyJWT(req,res,next)
{
    try{
    const accessToken = req.cookies?.accessToken;
    if(!accessToken)
    {
        const error = new Error("Access token expired");
        error.statusCode = 401;
        throw error;
    }
    const decoded = jwt.verify(accessToken,process.env.JWT_ACCESS_SECRET);
    req.user = decoded;
    next();
}
catch(err)
{
    err.statusCode = 401;
    throw err;
}
}

module.exports = verifyJWT;