const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { pool } = require("../config/db");
const { generateAccessToken,generateRefreshToken } = require("../utils/generateToken");
const hashToken = require("../utils/hashToken");

async function signupUser (userData){
    const { name,email,password } = userData;

    const userExists = await pool.query("SELECT id FROM users WHERE email = $1",[email]);
    if(userExists.rows.length > 0)
    {
        const error = new Error("Email already registered");
        error.statusCode = 409;
        throw error;
    }

    const hashedPassword = await bcrypt.hash(password,11);

    const result = await pool.query(
        `INSERT INTO users (name,email,password)
        VALUES ($1,$2,$3)
        RETURNING id, email, role
        `,
        [name,email,hashedPassword]
    );
    
    const user = result.rows[0];
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    const tokenHash = hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    
    await pool.query(`
        INSERT INTO refresh_tokens (user_id,token_hash,expires_at)
        VALUES ($1,$2,$3)
    `,[user.id,tokenHash,expiresAt]);

    return { accessToken,refreshToken };
}

async function loginUser(userData){
    const { email,password } = userData;
    console.log(userData);
    const result = await pool.query(
        "SELECT id, name, email, password, role FROM users WHERE email = $1",
        [email]
    );

    if(result.rows.length === 0)
    {
        const error = new Error("Invalid email or password");
        error.statusCode = 401;
        throw error;
    }

    const user = result.rows[0];

    const isPasswordValid = await bcrypt.compare(password,user.password);

    if(!isPasswordValid)
    {
        const error = new Error("Invalid email or password");
        error.statusCode = 401;
        throw error;
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    const tokenHash = hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    
    await pool.query(`
        INSERT INTO refresh_tokens (user_id,token_hash,expires_at)
        VALUES ($1,$2,$3)
    `,[user.id,tokenHash,expiresAt]);
    
    return { accessToken,refreshToken };
}

async function refreshUser(currToken){

    const client = await pool.connect();
    try
    {
        await client.query("BEGIN");

        const tokenHash = hashToken(currToken);

        const result = await client.query(
            `SELECT id, user_id 
            FROM refresh_tokens
            WHERE token_hash = $1
            AND revoked = false
            AND expires_at > NOW()
            FOR UPDATE`,
            [tokenHash]
        );
        if(result.rows.length === 0)
        {
            const error = new Error("Invalid or expired refresh token");
            error.statusCode = 401;
            throw error;
        }
        const decoded = jwt.verify(currToken,process.env.JWT_REFRESH_SECRET);

        const oldToken = result.rows[0];

        if(decoded.id !== oldToken.user_id)
        {
            const error = new Error("Invalid refresh token");
            error.statusCode = 401;
            throw error;
        }

        await client.query(
            `UPDATE refresh_tokens
            SET revoked = true
            WHERE id = $1`,
            [oldToken.id]
        );
         
        const res = await client.query(
            `SELECT id, role, email
            FROM users
            WHERE id = $1`,
            [oldToken.user_id]
        );

        const accessToken = generateAccessToken(res.rows[0]);
        const refreshToken = generateRefreshToken(res.rows[0]);
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
        await client.query(
            `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
            VALUES ($1,$2,$3)`,
            [res.rows[0].id, hashToken(refreshToken), expiresAt]
        );

        await client.query("COMMIT");

        return { accessToken,refreshToken };
    }
    catch(error)
    {
        await client.query("ROLLBACK");
        throw error;
    }
    finally {
        client.release();
    }
}

async function logoutUser(currToken){
    const client = await pool.connect();
    try{
        const hashedToken = hashToken(currToken);

        await client.query(
            `UPDATE refresh_tokens SET
            revoked = true 
            WHERE token_hash = $1 AND revoked = false`,
            [hashedToken]
        );
    }
    catch(err)
    {
        err.statusCode = 401;
        throw err;
    }
    finally{
        client.release();
    }
}
module.exports = { signupUser,loginUser,refreshUser,logoutUser };





//--------------------------------------------------------------------------------------------------------------------------------------------
//refreshUser = refreshUser does a Read -> Decide -> Write across multiple queries: Without FOR UPDATE, Request A and Request B could both read revoked = false before either updates it, causing both to generate and insert two valid refresh tokens.

//logoutUser = logoutUser is a single atomic UPDATE: There is no separate SELECT step before the UPDATE, and both requests are trying to achieve the exact same final state (revoked = true).
