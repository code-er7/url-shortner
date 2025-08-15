import express from 'express' ;
import mysql from 'mysql2' ; 
import dotenv from 'dotenv' ;
const app = express() ;
app.use(express.json()) ;
dotenv.config();


const db = mysql
  .createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  })
  .promise();

async function connectDatabase ( db ) { 
   try { 
     await db.connect()  ; 
     console.log("database connected  ! ")
   } 
   catch(err){
    console.log(`found and error ${err}`) ;
   }

}
connectDatabase(db);

app.get('/' , function(req , res ){res.send("hello from server ! ")});


app.post("/short", async (req, res) => {
  const { original_url, short_code } = req.body;

  // 1. Check required fields
  if (!original_url || !short_code) {
    return res
      .status(401)
      .json({ message: "Please give both fields as input" });
  }

  // 2. Validate URL format
  try {
    new URL(original_url);
  } catch (err) {
    return res.status(401).json({ message: "Invalid URL" });
  }

  // 3. Check if short_code already exists
  const [rows] = await db.query("SELECT * FROM urls WHERE short_code = ?", [
    short_code,
  ]);

  if (rows.length > 0) {
    return res.status(401).json({ message: "Short code already exists" });
  }

  // 4. Insert into DB
  try {
    await db.query(
      "INSERT INTO urls (short_code, original_url) VALUES (?, ?)",
      [short_code, original_url]
    );

    return res.json({
      message: "Short URL created",
      short_url: `http://localhost:3000/${short_code}`,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Database insert failed" });
  }
});


//redirect to the website 
app.get("/:short_code", async (req, res) => {
  const { short_code } = req.params;

  try {
    const [rows] = await db.query(
      "SELECT original_url FROM urls WHERE short_code = ?",
      [short_code]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Short code not found" });
    }

    let originalUrl = rows[0].original_url;

    return res.redirect(originalUrl);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
});

const port = process.env.PORT;

app.listen(port , ()=>{
    console.log(`app is listning on the port ${port} `) ;
});