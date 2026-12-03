const app = require("./app");
const {pool,connectDB} = require("./config/db");

const PORT = process.env.PORT || 3000;

//starting server
async function startServer(){
    try{
        await connectDB();
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    }
    catch(error)
    {
        console.log("Database Connection failed....",error.message);
        process.exit(1);
    }
}
startServer();